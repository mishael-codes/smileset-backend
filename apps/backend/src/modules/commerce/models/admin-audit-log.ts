import { model } from "@medusajs/framework/utils";

const AdminAuditLog = model.define("admin_audit_log", {
  id: model.id().primaryKey(),
  actor_id: model.text(),
  action: model.text(),
  resource_type: model.text(),
  resource_id: model.text(),
  before: model.json().nullable(),
  after: model.json().nullable(),
  request_id: model.text().nullable(),
});

export default AdminAuditLog;
