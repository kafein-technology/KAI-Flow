#!/usr/bin/env python3
"""
KAI-Flow Workflow Export Script
==================================

Export workflows to distributable YAML bundle.
- Preserves original workflow and credential UUIDs
- Extracts credential structure with empty values

Usage:
    cd backend
    python -m scripts.export_workflows --ids "uuid1,uuid2" --output ./export_bundle
    python -m scripts.export_workflows --user-email "admin@example.com" --output ./export_bundle
"""

import asyncio
import argparse
import json
import yaml
import uuid
import base64
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Any, Optional

import os
import sys
from pathlib import Path

from dotenv import load_dotenv, find_dotenv
load_dotenv(find_dotenv())

sys.path.insert(0, str(Path(__file__).parent.parent))

# NOTE: logging.basicConfig must be called BEFORE any app imports,
# because app modules trigger logging calls during import which
# auto-configure the root logger and make later basicConfig a no-op.
import logging
logging.basicConfig(level=logging.INFO, format="%(message)s", force=True)

if os.getenv("KAI_FLOW_LOGGING_PRESET", "").strip().lower() == "disabled":
    logging.disable(logging.CRITICAL)

logger = logging.getLogger(__name__)

from app.core.database import get_db_session_context
from app.core.encryption import decrypt_data
from app.models.workflow import Workflow
from app.models.user_credential import UserCredential
from app.models.user import User
from sqlalchemy import select

from scripts.workflow_bundle_utils import (
    CREDENTIAL_FIELD_NAMES,
    InlineAPIKeyError,
    collect_missing_error_workflow_warnings,
    flow_data_for_export,
)


def get_empty_secret_from_credential(credential: UserCredential) -> Dict[str, Any]:
    """
    Decrypt credential secret and clear all values.
    Returns the structure with empty strings.
    """
    try:
        encrypted_bytes = base64.b64decode(credential.encrypted_secret)
        actual_secret = decrypt_data(encrypted_bytes)
        
        if not actual_secret or not isinstance(actual_secret, dict):
            return {"api_key": ""}
        
        # Clear all values - keep the keys
        empty_secret = {}
        for key, value in actual_secret.items():
            if isinstance(value, dict):
                empty_secret[key] = {k: "" for k in value.keys()}
            else:
                empty_secret[key] = ""
        
        return empty_secret
        
    except Exception as e:
        logger.warning(f"Could not decrypt credential: {e}")
        return {"api_key": ""}


async def export_workflows(
    workflow_ids: Optional[List[str]] = None,
    user_email: Optional[str] = None,
    output_dir: str = "./export_bundle",
    export_name: str = "default"
):
    """
    Export workflows preserving original UUIDs.
    Credentials are exported with empty secrets (user fills them).
    """
    output_path = Path(output_dir)
    # Sanitize export name: remove spaces entirely
    safe_export_name = "".join(c for c in export_name.strip().lower() if c.isalnum() or c in "_-")
    flows_dir = output_path / "flows"
    flows_dir.mkdir(parents=True, exist_ok=True)
    
    config = {
        "version": "1.0",
        "generated_at": datetime.utcnow().isoformat() + "Z",
        "target_user_email": "admin@yourdomain.com",
        "workflows": [],
        "credentials": []
    }
    
    seen_credentials = {}  # cred_id_str -> credential info
    
    async with get_db_session_context() as db:
        # Get workflows to export
        workflows_to_export = []
        
        if workflow_ids:
            for wf_id in workflow_ids:
                try:
                    result = await db.execute(
                        select(Workflow).where(Workflow.id == uuid.UUID(wf_id))
                    )
                    workflow = result.scalar_one_or_none()
                    if workflow:
                        workflows_to_export.append(workflow)
                    else:
                        logger.warning(f"Workflow not found: {wf_id}")
                except Exception as e:
                    logger.warning(f"Invalid workflow ID {wf_id}: {e}")
        
        elif user_email:
            user_result = await db.execute(
                select(User).where(User.email == user_email)
            )
            user = user_result.scalar_one_or_none()
            if not user:
                logger.error(f"User not found: {user_email}")
                return
            
            wf_result = await db.execute(
                select(Workflow).where(Workflow.user_id == user.id)
            )
            workflows_to_export = wf_result.scalars().all()
            config["target_user_email"] = user_email
            logger.info(f"Exporting all workflows for: {user_email}")
        
        else:
            logger.error("Please provide --ids or --user-email")
            return
        
        if not workflows_to_export:
            logger.error("No workflows to export")
            return
        
        logger.info(f"Exporting {len(workflows_to_export)} workflow(s)...")
        
        # Validate the whole batch before writing any flow files.
        prepared = []
        for workflow in workflows_to_export:
            try:
                prepared.append((workflow, flow_data_for_export(workflow.flow_data)))
            except InlineAPIKeyError as exc:
                raise InlineAPIKeyError(f"{workflow.name} — {exc}") from exc

        for workflow, flow_data in prepared:
            
            for node in flow_data.get("nodes", []):
                node_data = node.get("data", {})
                
                for field_name in CREDENTIAL_FIELD_NAMES:
                    cred_id = node_data.get(field_name)
                    
                    if cred_id and isinstance(cred_id, str) and cred_id not in seen_credentials:
                        try:
                            cred_result = await db.execute(
                                select(UserCredential).where(UserCredential.id == uuid.UUID(cred_id))
                            )
                            cred = cred_result.scalar_one_or_none()
                            
                            if cred:
                                empty_secret = get_empty_secret_from_credential(cred)
                                seen_credentials[cred_id] = {
                                    "id": str(cred.id),  # Preserve original UUID
                                    "name": cred.name,
                                    "service_type": cred.service_type,
                                    "secret": empty_secret
                                }
                                logger.info(f"Credential: {cred.name} (ID: {cred_id})")
                        except Exception as e:
                            logger.warning(f"Could not process credential {cred_id}: {e}")
            
            safe_name = "".join(c if c.isalnum() or c in "_-" else "_" for c in workflow.name.lower())[:50]
            flow_file = f"flows/{safe_name}.json"
            (output_path / flow_file).write_text(
                json.dumps(flow_data, indent=2, default=str, ensure_ascii=False)
            )
            
            config["workflows"].append({
                "id": str(workflow.id),  # Preserve original UUID
                "name": workflow.name,
                "description": workflow.description or "",
                "is_public": workflow.is_public,
                "error_workflow": str(workflow.error_workflow) if workflow.error_workflow else None,
                "flow_file": flow_file
            })
            
            logger.info(f"Exported: {workflow.name} (ID: {workflow.id})")
        
        # Add all found credentials to config
        for cred_info in seen_credentials.values():
            config["credentials"].append(cred_info)

        for warning in collect_missing_error_workflow_warnings(config["workflows"]):
            logger.warning(warning)
    
    # Write YAML config
    yaml_content = yaml.dump(
        config, 
        default_flow_style=False, 
        sort_keys=False, 
        allow_unicode=True
    )
    (output_path / f"{safe_export_name}_workflows_config.yaml").write_text(yaml_content, encoding="utf-8")
    
    # Write README
    readme = f"""# KAI-Flow Workflow Export Bundle

Generated: {config['generated_at']}

## Contents
- {len(config['workflows'])} workflow(s)
- {len(config['credentials'])} credential(s) (empty - fill before import)

## Import Instructions

### 1. Edit `workflows_config.yaml`

- Set `target_user_email` to the target user's email
- Fill in all credential `secret` values

### 2. Run Import Script

```bash
cd backend
python -m scripts.import_workflows --config /path/to/{safe_export_name}_workflows_config.yaml
```

## Workflows

"""
    for wf in config["workflows"]:
        readme += f"- **{wf['name']}** (ID: `{wf['id']}`)\n"
    
    readme += "\n## Credentials\n\n"
    for cred in config["credentials"]:
        readme += f"- **{cred['name']}** ({cred['service_type']}) - ID: `{cred['id']}`\n"
        readme += f"  Fields: {list(cred['secret'].keys())}\n\n"
    
    (output_path / "README.md").write_text(readme, encoding="utf-8")
    
    logger.info("=" * 50)
    logger.info(f"Export complete: {output_path.absolute()}")
    logger.info(f"Workflows: {len(config['workflows'])}")
    logger.info(f"Credentials: {len(config['credentials'])}")
    logger.info("IMPORTANT: Fill credential secrets before import!")


def main():
    parser = argparse.ArgumentParser(
        description="Export KAI-Flow workflows to distributable bundle"
    )
    parser.add_argument("--ids", help="Comma-separated workflow UUIDs to export")
    parser.add_argument("--user-email", help="Export all workflows for this user")
    parser.add_argument("--output", required=True, help="Output directory path")
    parser.add_argument("--name", required=True, help="Export name (used for folder/file naming)")
    
    args = parser.parse_args()
    
    if not args.ids and not args.user_email:
        parser.error("Either --ids or --user-email is required")
    
    workflow_ids = None
    if args.ids:
        workflow_ids = [wid.strip() for wid in args.ids.split(",") if wid.strip()]
    
    try:
        asyncio.run(export_workflows(
            workflow_ids=workflow_ids,
            user_email=args.user_email,
            output_dir=args.output,
            export_name=args.name
        ))
    except InlineAPIKeyError as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()