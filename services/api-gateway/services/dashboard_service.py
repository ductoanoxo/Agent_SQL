"""Dashboard orchestration service."""

import logging
from core.dashboard_store import dashboard_store

logger = logging.getLogger(__name__)


class DashboardService:
    """Handles dashboard CRUD operations."""

    def create(self, name: str, owner_id: str, description: str | None, widgets: list[dict]):
        return dashboard_store.create_dashboard(name, owner_id, description, widgets)

    def get(self, dashboard_id: str):
        return dashboard_store.get_dashboard(dashboard_id)

    def list(self, owner_id: str, limit: int = 20):
        return dashboard_store.list_dashboards(owner_id, limit)

    def update(self, dashboard_id: str, fields: dict):
        return dashboard_store.update_dashboard(dashboard_id, fields)


dashboard_service = DashboardService()
