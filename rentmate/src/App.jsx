import CustomerPortal from "./CustomerPortal";
import { useState, useEffect } from "react";
import {
  Camera, LayoutDashboard, Package, CalendarDays, ClipboardList,
  AlertTriangle, Phone, Bell, ChevronDown, ChevronLeft, ChevronRight,
  Upload, Search, Check, Clock, Plus, X, Menu, Image
} from "lucide-react";
import "./App.css";

const API_URL = "http://localhost:5000/api";

async function fetchEquipment() {
  const response = await fetch(`${API_URL}/equipment`);
  if (!response.ok) throw new Error("Failed to fetch equipment");
  return response.json();
}

async function createEquipment(equipment) {
  const response = await fetch(`${API_URL}/equipment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(equipment)
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Failed to add equipment");
  }
  return response.json();
}

async function removeEquipment(id) {
  const response = await fetch(`${API_URL}/equipment/${id}`, {
    method: "DELETE"
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Failed to delete equipment");
  }
  return response.json();
}

async function fetchUsers() {
  const response = await fetch(`${API_URL}/users`);
  if (!response.ok) throw new Error("Failed to fetch users");
  return response.json();
}

async function createRental(rental) {
  const response = await fetch(`${API_URL}/rentals`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(rental)
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Failed to create rental");
  }
  return response.json();
}

async function fetchRentals() {
  const response = await fetch(`${API_URL}/rentals`);
  if (!response.ok) throw new Error("Failed to fetch rentals");
  return response.json();
}

async function fetchReservations() {
  const response = await fetch(`${API_URL}/reservations`);
  if (!response.ok) throw new Error("Failed to fetch reservations");
  return response.json();
}

async function updateReservation(id, updates) {
  const response = await fetch(`${API_URL}/reservations/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Failed to update reservation");
  }

  return response.json();
}


async function updateRental(id, updates) {
  const response = await fetch(`${API_URL}/rentals/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Failed to update rental");
  }
  return response.json();
}

async function fetchDamageReports() {
  const response = await fetch(`${API_URL}/damage-reports`);
  if (!response.ok) throw new Error("Failed to fetch damage reports");
  return response.json();
}

async function createDamageReport(report) {
  const response = await fetch(`${API_URL}/damage-reports`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(report)
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Failed to submit damage report");
  }

  return response.json();
}

async function deleteDamageReport(id) {
  const response = await fetch(`${API_URL}/damage-reports/${id}`, {
    method: "DELETE"
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Failed to delete damage report");
  }

  return response.json();
}

async function updateDamageReport(id, updates) {
  const response = await fetch(`${API_URL}/damage-reports/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Failed to update damage report");
  }

  return response.json();
}

function formatDamageReport(report) {
  const equipmentItem = report.equipmentId;
  return {
    ...report,
    id: report._id,
    item: equipmentItem && typeof equipmentItem === "object"
      ? equipmentItem.equipmentName || "Unknown equipment"
      : "Unknown equipment",
    description: report.damageDescription || ""
  };
}

function formatRental(rental) {
  const customer = rental.customerId;
  const equipmentItem = rental.equipmentId;
  const customerName = customer && typeof customer === "object"
    ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
    : "Unknown customer";
  const equipmentName = equipmentItem && typeof equipmentItem === "object"
    ? equipmentItem.equipmentName || "Unknown equipment"
    : "Unknown equipment";

  return {
    ...rental,
    id: rental._id,
    name: customerName || "Unknown customer",
    item: equipmentName,
    status: rental.status === "Active" ? "Check-in" : rental.status === "Overdue" ? "Pending" : rental.status
  };
}

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("rentmateUser") || "null");
    } catch {
      return null;
    }
  });
  const [activePage, setActivePage] = useState("Dashboard");
  const [rentals, setRentals] = useState([]);
  const [rentalHistory, setRentalHistory] = useState([]);
  const [reservations, setReservations] = useState([]); 
  const [loadingReservations, setLoadingReservations] = useState(true);
  const [loadingRentals, setLoadingRentals] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [showRentalForm, setShowRentalForm] = useState(false);
  const [rentalForm, setRentalForm] = useState({
    customerId: "",
    equipmentId: "",
    checkOutDate: new Date().toISOString().slice(0, 10),
    dueDate: ""
  });
  const [equipment, setEquipment] = useState([]);
  const [loadingEquipment, setLoadingEquipment] = useState(true);
  const [month, setMonth] = useState(10);
  const [year, setYear] = useState(2026);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [newItem, setNewItem] = useState({
  name: "",
  category: "Camera",
  price: "",
  quantity: 1,
  status: "Available"
});
  const [damagePhotos, setDamagePhotos] = useState([]);
  const [damageDescription, setDamageDescription] = useState("");
  const [damageItem, setDamageItem] = useState("Sony A7S III");
  const [damageReports, setDamageReports] = useState([]);
  const [loadingDamageReports, setLoadingDamageReports] = useState(true);

  useEffect(() => {
    async function loadCustomers() {
      try {
        const data = await fetchUsers();
        const users = Array.isArray(data) ? data : data.users || [];
        setCustomers(users.filter(user => user.role === "Customer"));
      } catch (error) {
        console.error("Customer loading error:", error);
        alert("Unable to load customers. Check your users API route.");
      }
    }
    loadCustomers();
  }, []);

  useEffect(() => {
    async function loadEquipment() {
      try {
        const data = await fetchEquipment();
        setEquipment(data);
      } catch (error) {
        console.error("Equipment loading error:", error);
        alert("Unable to load equipment. Please check that the backend is running.");
      } finally {
        setLoadingEquipment(false);
      }
    }

    loadEquipment();
  }, []);

 
useEffect(() => {
  async function loadRentals() {
    try {
      const data = await fetchRentals();
      setRentals(
        data
          .filter(rental => ["Active", "Overdue"].includes(rental.status))
          .map(formatRental)
      );
      setRentalHistory(
        data
          .filter(rental => rental.status === "Returned")
          .map(formatRental)
      );
    } catch (error) {
      console.error("Rental loading error:", error);
      alert("Unable to load rentals. Please check that the backend is running.");
    } finally {
      setLoadingRentals(false);
    }
  }

  loadRentals();
}, []);



useEffect(() => {
  async function loadReservations() {
    try {
      const data = await fetchReservations();
      setReservations(data);
    } catch (error) {
      console.error("Reservation loading error:", error);
      alert("Unable to load reservations.");
    } finally {
      setLoadingReservations(false);
    }
  }

  loadReservations();
}, []);


  useEffect(() => {
    if (equipment.length > 0 && !equipment.some(item => item.equipmentName === damageItem)) {
      setDamageItem(equipment[0].equipmentName);
    }
  }, [equipment, damageItem]);

  useEffect(() => {
    async function loadDamageReports() {
      try {
        const data = await fetchDamageReports();
        setDamageReports(data.map(formatDamageReport));
      } catch (error) {
        console.error("Damage reports loading error:", error);
        alert("Unable to load damage reports. Please check that the backend is running.");
      } finally {
        setLoadingDamageReports(false);
      }
    }

    loadDamageReports();
  }, []);

  async function handleLogin(email, password) {
    const response = await fetch(`${API_URL}/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || "Unable to log in.");
    }


    localStorage.setItem("rentmateToken", data.token);
    localStorage.setItem("rentmateUser", JSON.stringify(data.user));
    setCurrentUser(data.user);
  }

  function handleLogout() {
    localStorage.removeItem("rentmateToken");
    localStorage.removeItem("rentmateUser");
    setCurrentUser(null);
  }

  const navItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Equipment", icon: Package },
    { name: "Reservations", icon: CalendarDays },
    { name: "Rental Log", icon: ClipboardList },
    { name: "Rental History", icon: ClipboardList },
    { name: "Damage Reports", icon: AlertTriangle },
    { name: "Contact", icon: Phone }
  ];

  function changeMonth(direction) {
    let next = month + direction;
    if (next > 11) {
      setMonth(0);
      setYear(year + 1);
    } else if (next < 0) {
      setMonth(11);
      setYear(year - 1);
    } else {
      setMonth(next);
    }
  }

  async function addEquipment(e) {
    e.preventDefault();

    try {
      const result = await createEquipment({
        equipmentName: newItem.name,
        category: newItem.category,
        pricePerDay: Number(newItem.price),
        quantity: Number(newItem.quantity),
        availableQuantity: Number(newItem.quantity),
        status: newItem.status
      });

      setEquipment(prev => [...prev, result.equipment]);
      setNewItem({
        name: "",
        category: "Camera",
        price: "",
        quantity: 1,
        status: "Available"
      });
      setShowForm(false);
      alert("Equipment added successfully!");
    } catch (error) {
      console.error("Add equipment error:", error);
      alert(error.message || "Failed to save equipment.");
    }
  }

  async function deleteEquipment(id) {
    if (!window.confirm("Delete this equipment?")) return;

    try {
      await removeEquipment(id);
      setEquipment(prev => prev.filter(item => item._id !== id));
    } catch (error) {
      console.error("Delete equipment error:", error);
      alert(error.message || "Failed to delete equipment.");
    }
  }

  async function handleCreateRental(e) {
    e.preventDefault();

    const selectedEquipment = equipment.find(item => item._id === rentalForm.equipmentId);
    if (!selectedEquipment) {
      alert("Please select equipment.");
      return;
    }

    if (selectedEquipment.status !== "Available" || Number(selectedEquipment.availableQuantity ?? selectedEquipment.quantity ?? 1) < 1) {
      alert("This equipment is currently unavailable.");
      return;
    }

    const start = new Date(`${rentalForm.checkOutDate}T00:00:00`);
    const end = new Date(`${rentalForm.dueDate}T00:00:00`);
    const rentalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    if (!rentalForm.customerId || !rentalForm.dueDate || rentalDays < 1) {
      alert("Please select a customer and a due date after the checkout date.");
      return;
    }

    const pricePerDay = Number(selectedEquipment.pricePerDay);
    try {
      const result = await createRental({
        customerId: rentalForm.customerId,
        equipmentId: selectedEquipment._id,
        checkOutDate: start.toISOString(),
        dueDate: end.toISOString(),
        rentalDays,
        pricePerDay,
        totalAmount: rentalDays * pricePerDay,
        lateFee: 0,
        status: "Active"
      });

      const refreshed = await fetchRentals();
      setRentals(refreshed.filter(rental => ["Active", "Overdue"].includes(rental.status)).map(formatRental));
      const updatedEquipment = await fetchEquipment();
      setEquipment(updatedEquipment);
      setRentalForm({ customerId: "", equipmentId: "", checkOutDate: new Date().toISOString().slice(0, 10), dueDate: "" });
      setShowRentalForm(false);
      alert("Rental created successfully!");
    } catch (error) {
      console.error("Create rental error:", error);
      alert(error.message || "Failed to create rental.");
    }
  }

  async function markReturned(id) {
    try {
      await updateRental(id, {
        status: "Returned",
        actualReturnDate: new Date().toISOString()
      });
      const refreshed = await fetchRentals();

        setRentals(
          refreshed
            .filter(rental => ["Active", "Overdue"].includes(rental.status))
            .map(formatRental)
        );

        setRentalHistory(
          refreshed
            .filter(rental => rental.status === "Returned")
            .map(formatRental)
        );
      const updatedEquipment = await fetchEquipment();
      setEquipment(updatedEquipment);
      alert("Rental marked as returned!");
    } catch (error) {
      console.error("Return rental error:", error);
      alert(error.message || "Failed to update rental.");
    }
  }

  async function handleReservationDecision(id, status) {
    const action = status === "Approved" ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this reservation?`)) {
      return;
    }

    try {
      await updateReservation(id, { status });

      const updatedReservations = await fetchReservations();
      setReservations(updatedReservations);

      const updatedEquipment = await fetchEquipment();
      setEquipment(updatedEquipment);

      const updatedRentals = await fetchRentals();
      setRentals(
        updatedRentals
          .filter(rental => ["Active", "Overdue"].includes(rental.status))
          .map(formatRental)
      );
      alert(`Reservation ${action}d successfully!`);
    } catch (error) {
      console.error("Reservation update error:", error);
      alert(error.message || "Unable to update reservation.");
    }
  }

  function uploadPhotos(e) {
    const files = Array.from(e.target.files || []);

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        setDamagePhotos(prev => [
          ...prev,
          { name: file.name, url: reader.result }
        ]);
      };
      reader.readAsDataURL(file);
    });

    e.target.value = "";
  }

  async function submitDamage(e) {
    e.preventDefault();

    const selectedEquipment = equipment.find(
      item => item.equipmentName === damageItem
    );

    if (!selectedEquipment) {
      alert("Please select valid equipment.");
      return;
    }

    const relatedRental = rentals.find(
      rental => rental.equipmentId?._id === selectedEquipment._id
    );

    if (!relatedRental) {
      alert("A damage report can only be submitted for equipment with an active rental.");
      return;
    }

    try {
      const result = await createDamageReport({
        rentalId: relatedRental._id,
        customerId: relatedRental.customerId?._id,
        equipmentId: selectedEquipment._id,
        damageDescription,
        damagePhotos: damagePhotos.map(photo => photo.url),
        severity: "Moderate",
        repairCost: 0,
        reportDate: new Date().toISOString(),
        status: "Pending"
      });

      const savedReport = result.damageReport || result.report || result;
      setDamageReports(prev => [formatDamageReport(savedReport), ...prev]);
      setDamageDescription("");
      setDamagePhotos([]);
      alert("Damage report submitted successfully!");
    } catch (error) {
      console.error("Damage report submission error:", error);
      alert(error.message || "Failed to submit damage report.");
    }
  }
    async function handleDamageReportUpdate(id, updates) {
      try {
        const updatedReport = await updateDamageReport(id, updates);

        setDamageReports(prev =>
          prev.map(report =>
            report.id === id
              ? formatDamageReport(updatedReport)
              : report
          )
        );

        alert("Damage report updated successfully!");
      } catch (error) {
        console.error("Damage report update error:", error);
        alert(error.message || "Failed to update damage report.");
      }
    }

async function handleDeleteDamageReport(id) {
  if (!window.confirm("Are you sure you want to delete this damage report?")) {
    return;
  }

  try {
    await deleteDamageReport(id);

    setDamageReports(prev =>
      prev.filter(report => report.id !== id)
    );

    alert("Damage report deleted successfully!");
  } catch (error) {
    console.error("Delete damage report error:", error);
    alert(error.message || "Failed to delete damage report.");
  }
}


    if (!currentUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

if (currentUser.role === "Customer") {
  return (
    <CustomerPortal
      user={currentUser}
      onLogout={handleLogout}
    />
  );
}

  return (
    <div className="app">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Camera size={25} /></div>
          <div>Rent<span>Mate</span></div>
        </div>

        <div className="side-label">MAIN MENU</div>

        <nav>
          {navItems.map(item => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? "selected" : ""}`}
              onClick={() => {
                setActivePage(item.name);
                setMenuOpen(false);
              }}
            >
              <item.icon size={18} />
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div>
            <strong>Need help?</strong>
            <p>Have questions about your rentals?</p>
            <button onClick={() => setActivePage("Contact")}>Contact support →</button>
          </div>

          <div className="user-profile">
            <div className="user-avatar">{`${currentUser.firstName?.[0] || ""}${currentUser.lastName?.[0] || ""}`}</div>
            <div>
              <strong>{currentUser.firstName} {currentUser.lastName}</strong>
              <span>Administrator</span>
              <button className="logout-button" onClick={handleLogout}>Log out</button>
            </div>
            <ChevronDown size={16} />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>
            <Menu />
          </button>
          <div className="breadcrumb">RentMate <span>/</span> {activePage}</div>
          <div className="topbar-right">
            <span className="today-date">Tuesday, November 10, 2026</span>
            <button className="notification" title="Notifications">
              <Bell size={19} /><i />
            </button>
            <div className="header-user">{`${currentUser.firstName?.[0] || ""}${currentUser.lastName?.[0] || ""}`}</div>
          </div>
        </header>

        <div className="page-content">
          {activePage === "Dashboard" && (
            <>
              <div className="welcome">
                <div>
                  <span className="section-label">RENTAL MANAGEMENT</span>
                  <h1>Welcome back, {currentUser.firstName}! 👋</h1>
                  <p>Here's what's happening with your rental business today.</p>
                </div>
                <button className="add-button" onClick={() => {
                  setActivePage("Equipment");
                  setShowForm(true);
                }}>
                  <Plus size={17} /> Add equipment
                </button>
              </div>

              <div className="summary-cards">
                <SummaryCard icon={<Package />} label="Total Equipment" value={equipment.length} />
                <SummaryCard icon={<ClipboardList />} label="Active Rentals" value={rentals.length} />
                <SummaryCard icon={<Clock />} label="Pending Returns" value={rentals.filter(r => r.status === "Pending").length} />
                <SummaryCard icon={<AlertTriangle />} label="Damage Reports" value={damageReports.length} />
              </div>

              <div className="dashboard-panels">
                <CalendarPanel
                  month={month}
                  year={year}
                  changeMonth={changeMonth}
                />

                <RentalPanel
                  rentals={rentals}
                  markReturned={markReturned}
                  loading={loadingRentals}
                />

                <DamagePanel
                  damagePhotos={damagePhotos}
                  uploadPhotos={uploadPhotos}
                  damageDescription={damageDescription}
                  setDamageDescription={setDamageDescription}
                  damageItem={damageItem}
                  setDamageItem={setDamageItem}
                  equipment={equipment}
                  submitDamage={submitDamage}
                  damageReports={damageReports}
                  setDamagePhotos={setDamagePhotos}
                  loadingDamageReports={loadingDamageReports}
                />
              </div>
            </>
          )}

          {activePage === "Equipment" && (
            <section>
              <PageTitle
                title="Equipment Management"
                subtitle="Manage the items available for rent."
                action={<button className="add-button" onClick={() => setShowForm(true)}><Plus size={17} /> Add equipment</button>}
              />

              {showForm && (
                <form className="equipment-form" onSubmit={addEquipment}>
                  <div className="form-heading">
                    <h3>Add new equipment</h3>
                    <button type="button" onClick={() => setShowForm(false)}><X /></button>
                  </div>
                  <label>Equipment name
                    <input required placeholder="Enter equipment name" value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} />
                  </label>
                  <label>Category
                    <select value={newItem.category} onChange={e => setNewItem({...newItem, category: e.target.value})}>
                      <option>Camera</option><option>Drone</option><option>Accessories</option><option>Audio</option><option>Other</option>
                    </select>
                  </label>
                  <label>Daily rental price
                    <input required type="number" min="1" placeholder="₱ Price" value={newItem.price} onChange={e => setNewItem({...newItem, price: e.target.value})} />
                  </label>
                  <label>Quantity
                    <input
                      required
                      type="number"
                      min="1"
                      step="1"
                      placeholder="Enter quantity"
                      value={newItem.quantity}
                      onChange={e => setNewItem({...newItem, quantity: e.target.value})}
                  />
                </label>
                  <button className="add-button" type="submit">Save equipment</button>
                </form>
              )}

              <div className="content-card">
                <div className="card-heading"><h3>Equipment list</h3><span>{equipment.length} items</span></div>
                <div className="table-scroll">
                  <table>
                    <tr>
                      <th>ITEM</th>
                      <th>CATEGORY</th>
                      <th>PRICE / DAY</th>
                      <th>QUANTITY</th>
                      <th>AVAILABLE</th>
                      <th>STATUS</th>
                      <th>ACTION</th>
                      </tr>
                    <tbody>
                      {loadingEquipment ? (
                        <tr><td colSpan="5">Loading equipment...</td></tr>
                      ) : equipment.length === 0 ? (
                        <tr><td colSpan="5">No equipment added yet.</td></tr>
                      ) : equipment.map(item => (
                        <tr key={item._id}>
                        <td><strong>{item.equipmentName}</strong></td>
                        <td>{item.category}</td>
                        <td>₱{Number(item.pricePerDay).toLocaleString()}</td>

                        <td>{item.quantity}</td>
                        <td>{item.availableQuantity}</td>

                        <td>
                          <span className={`status ${item.status.toLowerCase()}`}>
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <button className="delete-button" onClick={() => deleteEquipment(item._id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {activePage === "Reservations" && (
            <section>
              <PageTitle
                title="Reservation Management"
                subtitle="Review and manage customer rental requests."
              />

              <div className="content-card">
                <div className="card-heading">
                  <h3>Customer Reservations</h3>
                  <span>{reservations.length} requests</span>
                </div>

                {loadingReservations ? (
                  <div className="empty-message">Loading reservations...</div>
                ) : reservations.length === 0 ? (
                  <div className="empty-message">No reservation requests yet.</div>
                ) : (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>CUSTOMER</th>
                          <th>EQUIPMENT</th>
                          <th>START DATE</th>
                          <th>END DATE</th>
                          <th>TOTAL PRICE</th>
                          <th>STATUS</th>
                          <th>ACTION</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reservations.map(item => (
                          <tr key={item._id}>
                            <td>
                              <strong>
                                {item.customerId
                                  ? `${item.customerId.firstName || ""} ${item.customerId.lastName || ""}`.trim()
                                  : "Unknown customer"}
                              </strong>
                            </td>
                            <td>{item.equipmentId?.equipmentName || "Unknown equipment"}</td>
                            <td>{new Date(item.startDate).toLocaleDateString()}</td>
                            <td>{new Date(item.endDate).toLocaleDateString()}</td>
                            <td>₱{Number(item.totalPrice).toLocaleString()}</td>
                            <td>
                              <span className={`status ${
                                item.status === "Approved"
                                  ? "available"
                                  : item.status === "Pending"
                                    ? "pending-status"
                                    : "unavailable"
                              }`}>
                                {item.status}
                              </span>
                            </td>
                            <td>
                              {item.status === "Pending" ? (
                                <div className="reservation-admin-actions">
                                  <button
                                    className="return-button"
                                    onClick={() => handleReservationDecision(item._id, "Approved")}
                                  >
                                    Approve
                                  </button>
                                  <button
                                    className="delete-button"
                                    onClick={() => handleReservationDecision(item._id, "Rejected")}
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                <span>No action</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {activePage === "Rental Log" && (
            <section>
              <PageTitle
                title="Rental Log"
                subtitle="Monitor customer check-outs and returns."
                action={<button className="add-button" onClick={() => setShowRentalForm(true)}><Plus size={17} /> Create rental</button>}
              />
              {showRentalForm && (
                <form className="equipment-form" onSubmit={handleCreateRental}>
                  <div className="form-heading">
                    <h3>Create new rental</h3>
                    <button type="button" onClick={() => setShowRentalForm(false)}><X /></button>
                  </div>
                  <label>Customer
                    <select required value={rentalForm.customerId} onChange={e => setRentalForm({ ...rentalForm, customerId: e.target.value })}>
                      <option value="">Select customer</option>
                      {customers.map(customer => <option key={customer._id} value={customer._id}>{customer.firstName} {customer.lastName} ({customer.email})</option>)}
                    </select>
                  </label>
                  <label>Equipment
                    <select required value={rentalForm.equipmentId} onChange={e => setRentalForm({ ...rentalForm, equipmentId: e.target.value })}>
                      <option value="">Select equipment</option>
                      {equipment.filter(item => item.status === "Available" && Number(item.availableQuantity ?? item.quantity ?? 1) > 0).map(item => <option key={item._id} value={item._id}>{item.equipmentName} · ₱{Number(item.pricePerDay).toLocaleString()} / day</option>)}
                    </select>
                  </label>
                  <label>Checkout date
                    <input required type="date" value={rentalForm.checkOutDate} onChange={e => setRentalForm({ ...rentalForm, checkOutDate: e.target.value })} />
                  </label>
                  <label>Due date
                    <input required type="date" min={rentalForm.checkOutDate} value={rentalForm.dueDate} onChange={e => setRentalForm({ ...rentalForm, dueDate: e.target.value })} />
                  </label>
                  <button className="add-button" type="submit">Save rental</button>
                  {customers.length === 0 && <p className="empty-message">No customers found. Add a user with the Customer role first.</p>}
                </form>
              )}
              <div className="content-card">
                <div className="card-heading"><h3>Current rentals</h3><span>{rentals.length} records</span></div>
                {loadingRentals ? <div className="empty-message">Loading rentals...</div> : (
                  <RentalList rentals={rentals} markReturned={markReturned} />
                )}
              </div>
            </section>
          )}

{activePage === "Rental History" && (
  <section>
    <PageTitle
      title="Rental History"
      subtitle="View all completed customer rentals."
    />

    <div className="content-card">
      <div className="card-heading">
        <h3>Completed Rentals</h3>
        <span>{rentalHistory.length} records</span>
      </div>

      {rentalHistory.length === 0 ? (
        <div className="empty-message">
          No completed rentals yet.
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>CUSTOMER</th>
                <th>EQUIPMENT</th>
                <th>CHECKOUT DATE</th>
                <th>DUE DATE</th>
                <th>RETURN DATE</th>
                <th>TOTAL AMOUNT</th>
                <th>STATUS</th>
              </tr>
            </thead>

            <tbody>
              {rentalHistory.map(item => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.item}</td>
                  <td>
                    {new Date(item.checkOutDate).toLocaleDateString()}
                  </td>
                  <td>
                    {new Date(item.dueDate).toLocaleDateString()}
                  </td>
                  <td>
                    {item.actualReturnDate
                      ? new Date(item.actualReturnDate).toLocaleDateString()
                      : "Not recorded"}
                  </td>
                  <td>
                    ₱{Number(item.totalAmount || 0).toLocaleString()}
                  </td>
                  <td>
                    <span className="status available">
                      Returned
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </section>
)}        
    {activePage === "Damage Reports" && (
      <section>
        <PageTitle
          title="Damage Reports"
          subtitle="View and manage submitted equipment damage reports."
        />

        <div className="content-card">
          <div className="card-heading">
            <h3>Reported damages</h3>
            <span>{damageReports.length} reports</span>
          </div>

          {loadingDamageReports ? (
            <div className="empty-message">Loading damage reports...</div>
          ) : damageReports.length === 0 ? (
            <div className="empty-message">No damage reports submitted yet.</div>
          ) : (
            damageReports.map(report => (
              <div className="report-row" key={report.id}>
                <AlertTriangle size={20} />

                <div>
                  <strong>{report.item}</strong>

                  <p>
                    Customer: {report.customerId
                      ? `${report.customerId.firstName || ""} ${report.customerId.lastName || ""}`.trim()
                      : "Unknown customer"}
                  </p>

                  <p>{report.description}</p>

                  <p>
                    Report date: {report.reportDate
                      ? new Date(report.reportDate).toLocaleDateString()
                      : "Not available"}
                  </p>

                  <p>Severity: {report.severity || "Not specified"}</p>

                  <p>
                    Repair cost: ₱{Number(report.repairCost || 0).toLocaleString()}
                  </p>

                  {report.damagePhotos?.length > 0 && (
                    <div className="photo-previews">
                      {report.damagePhotos.map((photo, index) => (
                        <div key={index}>
                          <img
                            src={photo}
                            alt={`Damage ${index + 1}`}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  
<label>Damage severity</label>
<select
  value={report.severity || "Minor"}
  onChange={e =>
    handleDamageReportUpdate(report.id, {
      severity: e.target.value
    })
  }
>
  <option value="Minor">Minor</option>
  <option value="Moderate">Moderate</option>
  <option value="Major">Major</option>
</select>

<label>Repair cost (₱)</label>
<input
  type="number"
  min="0"
  defaultValue={report.repairCost || 0}
  key={`${report.id}-${report.repairCost}`}
  onBlur={e => {
    const cost = Number(e.target.value);

    if (cost >= 0 && cost !== Number(report.repairCost || 0)) {
      handleDamageReportUpdate(report.id, {
        repairCost: cost
      });
    }
  }}
/>

              <label>Report status</label>
              <select
                value={report.status}
                onChange={e =>
                  handleDamageReportUpdate(report.id, {
                    status: e.target.value
                  })
                }
              >
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
              </select>
              <button
                type="button"
                className="delete-button"
                onClick={() => handleDeleteDamageReport(report.id)}
              >
                Delete Report
              </button>

                </div>
              </div>
            ))
          )}
        </div>
      </section>
    )}


          {activePage === "Contact" && (
            <section>
              <PageTitle title="Contact Support" subtitle="Get in touch with the RentMate team." />
              <div className="content-card contact-card">
                <Phone size={30} />
                <h2>We're here to help.</h2>
                <p>Contact your rental system administrator for assistance.</p>
                <p>Email: support@rentmate.local</p>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

function SummaryCard({icon,label,value}) {
  return (
    <div className="summary-card">
      <div className="summary-icon">{icon}</div>
      <div><span>{label}</span><strong>{value}</strong></div>
    </div>
  );
}

function PageTitle({title,subtitle,action}) {
  return (
    <div className="welcome page-title">
      <div><span className="section-label">RENTMATE WORKSPACE</span><h1>{title}</h1><p>{subtitle}</p></div>
      {action}
    </div>
  );
}

function CalendarPanel({month,year,changeMonth}) {
  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const firstDay = new Date(year,month,1).getDay();
  const daysInMonth = new Date(year,month+1,0).getDate();
  const previousDays = new Date(year,month,0).getDate();

  const cells = Array.from({length:42},(_,i) => {
    const day = i-firstDay+1;
    if(day<=0) return {day:previousDays+day,other:true};
    if(day>daysInMonth) return {day:day-daysInMonth,other:true};
    return {day,other:false};
  });

  const bookings = [
    {day:8,title:"Sony A7S III · Booked"},
    {day:12,title:"Drone · Booked"},
    {day:19,title:"Camera Kit · Booked"}
  ];
  return (
    <div className="dashboard-card calendar-panel">
      <div className="panel-header">
        <div><h2>Availability Calendar</h2><p>View your equipment schedule</p></div>
        <div className="month-controls">
          <button onClick={() => changeMonth(-1)}><ChevronLeft size={17}/></button>
          <span>{monthNames[month]} {year}</span>
          <button onClick={() => changeMonth(1)}><ChevronRight size={17}/></button>
        </div>
      </div>
      <div className="calendar-weekdays">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><div key={d}>{d}</div>)}
      </div>
      <div className="calendar-days">
        {cells.map((cell,i) => {
          const booking = !cell.other && bookings.find(b=>b.day===cell.day);
          return (
            <div className={`calendar-day ${cell.other?"other-month":""}`} key={i}>
              <span>{cell.day}</span>
              {booking && <div className="booking-label">{booking.title}</div>}
            </div>
          );
        })}
      </div>
      <div className="calendar-legend">
        <span><i className="legend-available"/>Available</span>
        <span><i className="legend-booked"/>Booked</span>
      </div>
    </div>
  );
}

function RentalPanel({rentals,markReturned,loading}) {
  return (
    <div className="dashboard-card rental-panel">
      <div className="panel-header">
        <div><h2>Check-out / Check-in</h2><p>Manage customer rentals</p></div>
      </div>
      <h4>Current Renters</h4>
      {loading && <p className="empty-message">Loading rentals...</p>}
      {!loading && rentals.filter(r=>r.status==="Check-in").map(r=>(
        <div className="renter-item" key={r.id}>
          <div><strong>{r.name}</strong><span>{r.item}</span></div>
          <button title="Mark as returned" onClick={()=>markReturned(r.id)}><Check size={17}/></button>
        </div>
      ))}
      <h4 className="pending-title">Pending Rentals</h4>
      {!loading && rentals.filter(r=>r.status==="Pending").map(r=>(
        <div className="renter-item pending" key={r.id}>
          <div><strong>{r.name}</strong><span>{r.item} · Pending</span></div>
          <span className="pending-dot"/>
        </div>
      ))}
      {!loading && rentals.length===0 && <p className="empty-message">No active rentals.</p>}
      <p className="panel-hint">Click the check icon to record an item return.</p>
    </div>
  );
}

function DamagePanel({
  damagePhotos,uploadPhotos,damageDescription,setDamageDescription,
  damageItem,setDamageItem,equipment,submitDamage,damageReports,setDamagePhotos,
  loadingDamageReports
}) {
  return (
    <div className="dashboard-card damage-panel">
      <div className="panel-header">
        <div><h2>Damage Report Form</h2><p>Record equipment condition</p></div>
      </div>
      <form onSubmit={submitDamage}>
        <label className="damage-label">Equipment</label>
        <select value={damageItem} onChange={e=>setDamageItem(e.target.value)}>
          {equipment.map(item=><option key={item._id} value={item.equipmentName}>{item.equipmentName}</option>)}
        </select>
        <label className="damage-label">Upload photos</label>
        <label className="upload-area">
          <Upload size={25}/>
          <span>Click to upload photos</span>
          <small>PNG, JPG or JPEG</small>
          <input type="file" accept="image/*" multiple onChange={uploadPhotos}/>
        </label>
        {damagePhotos.length>0 && (
          <div className="photo-previews">
            {damagePhotos.map((photo,i)=>(
              <div key={i}>
                <img src={photo.url} alt={photo.name}/>
                <button type="button" onClick={()=>setDamagePhotos(prev=>prev.filter((_,index)=>index!==i))}><X size={13}/></button>
              </div>
            ))}
          </div>
        )}
        <label className="damage-label">Damage description</label>
        <textarea required rows="3" value={damageDescription} onChange={e=>setDamageDescription(e.target.value)} placeholder="Describe the damage found..."/>
        <button type="submit" className="submit-report">Submit report</button>
      </form>
      {loadingDamageReports
        ? <p className="report-count">Loading saved reports...</p>
        : damageReports.length>0 && <p className="report-count">{damageReports.length} report(s) submitted</p>}
    </div>
  );
}

function RentalList({rentals,markReturned}) {
  return (
    <div className="table-scroll">
      <table>
        <thead><tr><th>CUSTOMER</th><th>EQUIPMENT</th><th>STATUS</th><th>ACTION</th></tr></thead>
        <tbody>
          {rentals.map(r=>(
            <tr key={r.id}>
              <td>{r.name}</td><td>{r.item}</td>
              <td><span className={`status ${r.status==="Pending"?"pending-status":"available"}`}>{r.status}</span></td>
              <td>{r.status==="Check-in" && <button className="return-button" onClick={()=>markReturned(r.id)}>Check in</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submitLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-icon"><Camera size={25} /></div>
          <div>Rent<span>Mate</span></div>
        </div>
        <span className="section-label">RENTAL MANAGEMENT SYSTEM</span>
        <h1>Welcome back</h1>
        <p className="login-subtitle">Sign in to manage your rental business.</p>

        <form onSubmit={submitLogin} className="login-form">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>
          <div className="password-field">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {error && <p className="login-error">{error}</p>}
          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="login-footer">RentMate Equipment Rental Management</p>
      </div>
    </div>
  );
}

export default App;
