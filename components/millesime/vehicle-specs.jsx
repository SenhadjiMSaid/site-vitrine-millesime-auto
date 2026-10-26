import { Calendar, Fuel, Gauge, Settings2 } from "lucide-react";
import { formatKm } from "./data";

export function VehicleSpecs({ vehicle }) {
  const specs = [[Calendar, vehicle.year], [Gauge, formatKm(vehicle.km)], [Fuel, vehicle.fuel], [Settings2, vehicle.gearbox]];
  return <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-slate-600">{specs.map(([Icon, value]) => <div key={value} className="flex items-center gap-1.5"><Icon className="h-4 w-4 text-blue-900" aria-hidden="true" /><dd>{value}</dd></div>)}</dl>;
}
