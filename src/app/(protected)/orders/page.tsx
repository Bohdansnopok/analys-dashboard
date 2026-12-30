import AdminOrdersTable from "@/app/admin/(protected)/orders-table";
import "../../admin/admin.css";
import Stats from "@/components/stats/stats";
import "./orders.css";

export default function OrdersPage() {
  return (
    <div className="orders container">
      <Stats/>
      <AdminOrdersTable />
    </div>
  );
}
