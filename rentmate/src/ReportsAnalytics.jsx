import { useEffect, useState } from "react";
import {
  Activity,
  CircleDollarSign,
  ClipboardList,
  Package
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import "./styles/reports-analytics.css";

const API_URL = "http://localhost:5000/api";
const CATEGORIES = [
  "Camera",
  "Drone",
  "Lenses",
  "Lighting",
  "Accessories",
  "Audio",
  "Other"
];
const CATEGORY_COLORS = [
  "#52654b",
  "#829477",
  "#a9b69f",
  "#dfe7d8",
  "#bd9970",
  "#cbbda4",
  "#718568"
];
const RENTAL_ACTIVITY_STATUSES = new Set(["Active", "Overdue", "Returned"]);
const CURRENT_RENTAL_STATUSES = new Set(["Active", "Overdue"]);
const DATE_FILTERS = ["This Month", "Last Month", "This Year", "All Time"];

async function getJson(url, token) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Unable to load analytics data.");
  }
  return data;
}

function getId(reference) {
  const id = reference && typeof reference === "object"
    ? reference._id
    : reference;
  return id ? String(id) : "";
}

function getUniqueRentals(rentals) {
  const seen = new Set();
  return rentals.filter(rental => {
    const id = getId(rental._id);
    if (!id) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function getEquipmentCategory(equipment) {
  return CATEGORIES.includes(equipment?.category) ? equipment.category : "Other";
}

function getDateRange(filter, now) {
  const year = now.getFullYear();
  const month = now.getMonth();

  if (filter === "This Month") {
    return { start: new Date(year, month, 1), end: new Date(year, month + 1, 1) };
  }
  if (filter === "Last Month") {
    return { start: new Date(year, month - 1, 1), end: new Date(year, month, 1) };
  }
  if (filter === "This Year") {
    return { start: new Date(year, 0, 1), end: new Date(year + 1, 0, 1) };
  }
  return { start: null, end: null };
}

function isWithinRange(value, range) {
  if (!value) return false;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return false;
  return (!range.start || date >= range.start) && (!range.end || date < range.end);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

function getMonthStarts(filter, rentals, now) {
  const range = getDateRange(filter, now);
  let start;
  let end;

  if (range.start) {
    start = new Date(range.start.getFullYear(), range.start.getMonth(), 1);
    end = new Date(range.end.getFullYear(), range.end.getMonth(), 1);
  } else {
    const returnDates = rentals
      .filter(rental => rental.status === "Returned" && rental.actualReturnDate)
      .map(rental => new Date(rental.actualReturnDate))
      .filter(date => Number.isFinite(date.getTime()));
    const firstReturn = returnDates.length
      ? new Date(Math.min(...returnDates.map(date => date.getTime())))
      : new Date(now.getFullYear(), 0, 1);
    start = new Date(firstReturn.getFullYear(), firstReturn.getMonth(), 1);

    const latestReturnTime = returnDates.reduce(
      (latest, date) => Math.max(latest, date.getTime()),
      now.getTime()
    );
    const latestReturn = new Date(latestReturnTime);
    end = new Date(latestReturn.getFullYear(), latestReturn.getMonth() + 1, 1);
  }

  const months = [];
  for (const cursor = new Date(start); cursor < end; cursor.setMonth(cursor.getMonth() + 1)) {
    months.push(new Date(cursor.getFullYear(), cursor.getMonth(), 1));
  }
  return months;
}

function EmptyChart({ children }) {
  return <div className="reports-empty-chart">{children}</div>;
}

function ReportsAnalytics() {
  const [rentals, setRentals] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [dateFilter, setDateFilter] = useState("This Month");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let isMounted = true;
    let hasLoaded = false;

    async function loadAnalytics() {
      try {
        const token = localStorage.getItem("rentmateToken");
        if (!token) throw new Error("Please log in again to view analytics.");

        const [rentalData, equipmentData] = await Promise.all([
          getJson(`${API_URL}/rentals`, token),
          getJson(`${API_URL}/equipment`, token)
        ]);
        if (!Array.isArray(rentalData) || !Array.isArray(equipmentData)) {
          throw new Error("The server returned an invalid analytics response.");
        }

        if (isMounted) {
          setRentals(rentalData);
          setEquipment(equipmentData);
          setLoadError("");
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(error.message || "Unable to load analytics data.");
        }
      } finally {
        if (isMounted && !hasLoaded) {
          hasLoaded = true;
          setLoading(false);
        }
      }
    }

    loadAnalytics();
    const refreshInterval = setInterval(loadAnalytics, 30000);
    window.addEventListener("focus", loadAnalytics);

    return () => {
      isMounted = false;
      clearInterval(refreshInterval);
      window.removeEventListener("focus", loadAnalytics);
    };
  }, []);

  const uniqueRentals = getUniqueRentals(rentals);
  const now = new Date();
  const dateRange = getDateRange(dateFilter, now);
  const equipmentById = new Map(equipment.map(item => [getId(item._id), item]));
  const filteredActivityRentals = uniqueRentals.filter(rental =>
    rental.status !== "Cancelled" && isWithinRange(rental.checkOutDate, dateRange)
  );
  const completedRentals = uniqueRentals.filter(rental =>
    rental.status === "Returned" && isWithinRange(rental.actualReturnDate, dateRange)
  );
  const completedRentalValue = completedRentals.reduce((total, rental) => {
    const amount = Number(rental.totalAmount);
    return total + (Number.isFinite(amount) ? amount : 0);
  }, 0);
  const currentRentals = uniqueRentals.filter(rental =>
    CURRENT_RENTAL_STATUSES.has(rental.status)
  );
  const availableUnits = equipment.reduce((total, item) => {
    if (item.status !== "Available") return total;
    const quantity = Number(item.availableQuantity ?? 0);
    return total + (Number.isFinite(quantity) && quantity > 0 ? quantity : 0);
  }, 0);

  const mostRentedCounts = new Map();
  for (const rental of filteredActivityRentals) {
    if (!RENTAL_ACTIVITY_STATUSES.has(rental.status)) continue;
    const id = getId(rental.equipmentId);
    const equipmentRecord = equipmentById.get(id);
    const populatedName = rental.equipmentId?.equipmentName;
    const equipmentName = populatedName || equipmentRecord?.equipmentName || "Unknown equipment";
    const key = id || "unknown-equipment";
    const current = mostRentedCounts.get(key) || { name: equipmentName, count: 0 };
    current.count += 1;
    mostRentedCounts.set(key, current);
  }
  const mostRentedEquipment = Array.from(mostRentedCounts.values())
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name))
    .slice(0, 5);

  const monthStarts = getMonthStarts(dateFilter, uniqueRentals, now);
  const monthlyTotals = new Map();
  for (const rental of uniqueRentals) {
    if (rental.status !== "Returned" || !rental.actualReturnDate) continue;
    const returnedAt = new Date(rental.actualReturnDate);
    if (!Number.isFinite(returnedAt.getTime())) continue;
    const monthKey = `${returnedAt.getFullYear()}-${returnedAt.getMonth()}`;
    const amount = Number(rental.totalAmount);
    monthlyTotals.set(monthKey, (monthlyTotals.get(monthKey) || 0) + (Number.isFinite(amount) ? amount : 0));
  }
  const monthlyRentalValue = monthStarts.map(monthStart => ({
    month: monthStart.toLocaleDateString("en-PH", { month: "short", year: "numeric" }),
    value: monthlyTotals.get(`${monthStart.getFullYear()}-${monthStart.getMonth()}`) || 0
  }));

  const categoryCounts = new Map(CATEGORIES.map(category => [category, 0]));
  for (const rental of filteredActivityRentals) {
    if (!RENTAL_ACTIVITY_STATUSES.has(rental.status)) continue;
    const equipmentRecord = equipmentById.get(getId(rental.equipmentId));
    if (!equipmentRecord) continue;
    const category = getEquipmentCategory(equipmentRecord);
    categoryCounts.set(category, categoryCounts.get(category) + 1);
  }
  const categoryRentalCounts = CATEGORIES.map((category, index) => ({
    category,
    count: categoryCounts.get(category),
    color: CATEGORY_COLORS[index]
  }));
  const categoryRentalTotal = categoryRentalCounts.reduce((total, item) => total + item.count, 0);

  const inventoryTotals = new Map(CATEGORIES.map(category => [
    category,
    { category, available: 0, rented: 0 }
  ]));
  const equipmentByIdForInventory = new Map();

  for (const item of equipment) {
    const id = getId(item._id);
    if (id) equipmentByIdForInventory.set(id, item);
    const categoryTotals = inventoryTotals.get(getEquipmentCategory(item));
    if (item.status === "Available") {
      const quantity = Number(item.availableQuantity ?? 0);
      if (Number.isFinite(quantity) && quantity > 0) categoryTotals.available += quantity;
    }
  }

  const countedRentalIds = new Set();
  for (const rental of uniqueRentals) {
    if (!CURRENT_RENTAL_STATUSES.has(rental.status)) continue;
    const rentalId = getId(rental._id);
    if (rentalId && countedRentalIds.has(rentalId)) continue;
    if (rentalId) countedRentalIds.add(rentalId);

    const equipmentRecord = equipmentByIdForInventory.get(getId(rental.equipmentId));
    if (!equipmentRecord) continue;
    inventoryTotals.get(getEquipmentCategory(equipmentRecord)).rented += 1;
  }
  const inventoryByCategory = CATEGORIES.map(category => inventoryTotals.get(category));

  const hasInventory = equipment.length > 0;
  const hasReportData = rentals.length > 0 || equipment.length > 0;

  return (
    <section className="reports-page">
      <div className="reports-heading">
        <div>
          <span className="section-label">RENTMATE WORKSPACE</span>
          <h1>Reports &amp; Analytics</h1>
          <p>Monitor rental performance and equipment demand.</p>
        </div>
        <label className="reports-date-filter">
          <span>Date range</span>
          <select value={dateFilter} onChange={event => setDateFilter(event.target.value)}>
            {DATE_FILTERS.map(filter => <option key={filter}>{filter}</option>)}
          </select>
        </label>
      </div>

      {loadError && (
        <div className="reports-error" role="alert">
          {loadError}
          {hasReportData ? " Showing the most recently loaded data." : ""}
        </div>
      )}

      {loading ? (
        <div className="content-card reports-state">Loading reports and analytics...</div>
      ) : loadError && !hasReportData ? (
        <div className="content-card reports-state">
          Unable to load analytics. Check your connection and return to this page to retry.
        </div>
      ) : (
        <>
          <div className="reports-summary-cards">
            <SummaryCard
              icon={<ClipboardList />}
              label="Total Rentals"
              value={filteredActivityRentals.length.toLocaleString()}
            />
            <SummaryCard
              icon={<CircleDollarSign />}
              label="Completed Rental Value"
              value={formatCurrency(completedRentalValue)}
            />
            <SummaryCard
              icon={<Activity />}
              label="Active Rentals"
              value={currentRentals.length.toLocaleString()}
            />
            <SummaryCard
              icon={<Package />}
              label="Available Units"
              value={availableUnits.toLocaleString()}
            />
          </div>

          <div className="reports-chart-grid">
            <ChartCard title="Most Rented Equipment" subtitle="Checked-out rentals in the selected period">
              {mostRentedEquipment.length === 0 ? (
                <EmptyChart>No rental activity for this period.</EmptyChart>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mostRentedEquipment} layout="vertical" margin={{ top: 8, right: 18, bottom: 8, left: 8 }}>
                    <CartesianGrid stroke="#eeece6" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" width={115} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={value => [`${value} rentals`, "Rental count"]} />
                    <Bar dataKey="count" name="Rental count" fill="#52654b" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard title="Monthly Rental Value" subtitle="Completed rentals by actual return date">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyRentalValue} margin={{ top: 12, right: 18, bottom: 4, left: 6 }}>
                  <CartesianGrid stroke="#eeece6" strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 9 }} minTickGap={18} />
                  <YAxis tickFormatter={value => formatCurrency(value)} tick={{ fontSize: 9 }} width={72} />
                  <Tooltip formatter={value => [formatCurrency(value), "Completed rental value"]} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Completed rental value"
                    stroke="#52654b"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#52654b" }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Popular Equipment Categories" subtitle="Rental count by equipment category">
              {categoryRentalTotal === 0 ? (
                <EmptyChart>No category rental activity for this period.</EmptyChart>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryRentalCounts}
                      dataKey="count"
                      nameKey="category"
                      cx="50%"
                      cy="45%"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={2}
                    >
                      {categoryRentalCounts.map(item => (
                        <Cell key={item.category} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [
                        `${value} rentals (${((Number(value) / categoryRentalTotal) * 100).toFixed(1)}%)`,
                        name
                      ]}
                    />
                    <Legend verticalAlign="bottom" height={38} iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard title="Equipment Inventory Overview" subtitle="Current available units and active rentals by category">
              {!hasInventory ? (
                <EmptyChart>No equipment inventory is available.</EmptyChart>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={inventoryByCategory} margin={{ top: 12, right: 8, bottom: 6, left: 0 }}>
                    <CartesianGrid stroke="#eeece6" strokeDasharray="3 3" />
                    <XAxis dataKey="category" tick={{ fontSize: 9 }} interval={0} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(value, name) => [value, name]} />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    <Bar dataKey="available" name="Available units" fill="#829477" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="rented" name="Currently rented out" fill="#bd9970" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>
        </>
      )}
    </section>
  );
}

function SummaryCard({ icon, label, value }) {
  return (
    <div className="reports-summary-card">
      <div className="reports-summary-icon">{icon}</div>
      <div className="reports-summary-text">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <section className="content-card reports-chart-card">
      <div className="reports-chart-heading">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>
      <div className="reports-chart-frame">{children}</div>
    </section>
  );
}

export default ReportsAnalytics;
