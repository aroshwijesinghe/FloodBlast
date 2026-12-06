import { useEffect, useState } from "react";
import { adminService } from "../services/admin.service";
import { AuditLogTable } from "../components/admin/AuditLogTable";

export default function AuditLogPage() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => {
    void (async () => setRows(await adminService.auditLogs()))();
  }, []);
  return (
    <div style={{ padding: 16 }}>
      <h1>Audit log</h1>
      <AuditLogTable rows={rows} />
    </div>
  );
}
