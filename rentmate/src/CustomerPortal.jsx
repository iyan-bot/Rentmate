import { useEffect, useState } from "react";
import {
  Camera,
  LogOut,
  Package,
  CalendarDays,
  ClipboardList,
  AlertTriangle,
  Search,
  X,
  ArrowUpDown
} from "lucide-react";
import "./styles/CustomerPortal.css";

const API_URL = "http://localhost:5000/api";

export default function CustomerPortal({ user, onLogout }) {
  const customerId = user.id || user._id;

  const [equipment, setEquipment] = useState([]);
  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [equipmentCategory, setEquipmentCategory] = useState("All");
  const [equipmentSort, setEquipmentSort] = useState("newest");
  const [allEquipment, setAllEquipment] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [ownerReservations, setOwnerReservations] = useState([]);
  const [loadingOwnerReservations, setLoadingOwnerReservations] = useState(true);
  const [processingReservationId, setProcessingReservationId] = useState("");
  const [selectedCheckoutReservation, setSelectedCheckoutReservation] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [rentalHistory, setRentalHistory] = useState([]);
  const [activeRentals, setActiveRentals] = useState([]);
  const [rentalLoadError, setRentalLoadError] = useState("");
  const [ownerRentals, setOwnerRentals] = useState([]);
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [damageReports, setDamageReports] = useState([]);
  const [loadingDamageReports, setLoadingDamageReports] = useState(true);
  const [damageDescription, setDamageDescription] = useState("");
  const [selectedRental, setSelectedRental] = useState("");
  const [submittingDamage, setSubmittingDamage] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingReservations, setLoadingReservations] = useState(true);
  const [loadingRentalHistory, setLoadingRentalHistory] = useState(true);

  const [selected, setSelected] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [newEquipment, setNewEquipment] = useState({
    equipmentName: "",
    category: "Camera",
    description: "",
    pricePerDay: "",
    quantity: "",
    condition: "Good"
  });

  const [submittingEquipment, setSubmittingEquipment] = useState(false);
  const [equipmentMessage, setEquipmentMessage] = useState("");
  const [editingListing, setEditingListing] = useState(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editQuantity, setEditQuantity] = useState("");
  const [savingListing, setSavingListing] = useState(false);

  // Load equipment and separate rentable items from the customer's own listings
  async function loadEquipment() {
    try {
      const response = await fetch(`${API_URL}/equipment`);

      if (!response.ok) {
        throw new Error("Unable to load equipment");
      }

      const data = await response.json();
      setAllEquipment(data);

      setEquipment(
        data.filter((item) => {
          const ownerId = item.ownerId?._id || item.ownerId;

          return (
            item.status === "Available" &&
            Number(item.availableQuantity ?? item.quantity ?? 0) > 0 &&
            String(ownerId) !== String(customerId)
          );
        })
      );
    } catch (error) {
      console.error("Equipment loading error:", error);
    } finally {
      setLoading(false);
    }
  }

  // Open the edit listing modal
  function handleEditListing(item) {
    setEditingListing(item);
    setEditName(item.equipmentName || "");
    setEditPrice(item.pricePerDay ?? "");
    setEditQuantity(item.quantity ?? "");
  }

  // Save changes to the listing
  async function handleSaveListing(e) {
    e.preventDefault();

    const pricePerDay = Number(editPrice);
    const quantity = Number(editQuantity);
    const currentQuantity = Number(editingListing.quantity ?? 0);
    const currentAvailable = Number(editingListing.availableQuantity ?? currentQuantity);
    const currentlyRented = Math.max(0, currentQuantity - currentAvailable);

    if (
      !editName.trim() ||
      editPrice === "" ||
      !Number.isFinite(pricePerDay) ||
      pricePerDay <= 0 ||
      editQuantity === "" ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      window.alert("Enter a valid name, price, and whole number quantity of at least 1.");
      return;
    }

    if (quantity < currentlyRented) {
      window.alert(`You currently have ${currentlyRented} item(s) rented. Quantity cannot be lower than that.`);
      return;
    }

    const availableQuantity = quantity - currentlyRented;

    const token = localStorage.getItem("rentmateToken");
    if (!token) {
      window.alert("Please log in again. Your session token was not found.");
      return;
    }

    try {
      setSavingListing(true);

      const response = await fetch(
        `${API_URL}/equipment/${editingListing._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            equipmentName: editName.trim(),
            pricePerDay,
            quantity,
            availableQuantity
          })
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Unable to update listing.");
      }

      setEditingListing(null);
      await loadEquipment();
    } catch (error) {
      window.alert(error.message || "Unable to update listing.");
    } finally {
      setSavingListing(false);
    }
  }

  async function handleDeleteListing(itemId) {
    if (!window.confirm("Delete this listing?")) return;

    const token = localStorage.getItem("rentmateToken");
    if (!token) {
      window.alert("Please log in again. Your session token was not found.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/equipment/${itemId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Unable to delete listing.");
      }

      window.alert("Listing deleted.");
      await loadEquipment();
    } catch (error) {
      window.alert(error.message);
    }
  }

  // Load customer reservations
  async function loadReservations() {
    try {
      const token = localStorage.getItem("rentmateToken");
      const response = await fetch(
        `${API_URL}/reservations/customer/${customerId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load reservations.");
      }

      const data = await response.json();
      setReservations(data);
    } catch (error) {
      console.error("Reservation loading error:", error);
    } finally {
      setLoadingReservations(false);
    }
  }
  async function loadOwnerReservations() {
  try {
    const token = localStorage.getItem("rentmateToken");

    const response = await fetch(`${API_URL}/reservations/owner`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error("Unable to load incoming requests.");
    }

    setOwnerReservations(await response.json());
  } catch (error) {
    console.error("Owner reservation loading error:", error);
  } finally {
    setLoadingOwnerReservations(false);
  }
}

async function loadOwnerRentals() {
  try {
    const token = localStorage.getItem("rentmateToken");
    const response = await fetch(`${API_URL}/rentals`, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error("Unable to load owner rentals.");
    const data = await response.json();
    setOwnerRentals(data.filter((rental) => {
      const ownerId = rental.equipmentId?.ownerId?._id || rental.equipmentId?.ownerId;
      return String(ownerId) === String(customerId);
    }));
  } catch (error) {
    console.error("Owner rentals loading error:", error);
  }
}

async function reloadCustomerRentals() {
  try {
    const token = localStorage.getItem("rentmateToken");
    const response = await fetch(`${API_URL}/rentals/customer/${customerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error("Unable to load customer rentals.");
    const data = await response.json();
    setRentalHistory(data.filter((rental) => rental.status === "Returned"));
    setActiveRentals(data.filter((rental) => ["Active", "Overdue"].includes(rental.status)));
    setRentalLoadError("");
  } catch (error) {
    console.error("Rental loading error:", error);
    setRentalLoadError(error.message || "Unable to load your rentals.");
  } finally {
    setLoadingRentalHistory(false);
  }
}

async function handleRequestEarlyReturn(rentalId) {
  if (!window.confirm("Request to return this equipment early?")) return;
  const token = localStorage.getItem("rentmateToken");
  try {
    setProcessingReservationId(rentalId);
    const response = await fetch(`${API_URL}/rentals/${rentalId}/request-return`, {
      method: "PUT", headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Unable to request early return.");
    window.alert(data.message || "Early return requested.");
    await reloadCustomerRentals();
  } catch (error) {
    window.alert(error.message);
  } finally {
    setProcessingReservationId("");
  }
}

async function handleOwnerConfirmReturn(rentalId) {
  if (!window.confirm("Confirm that the equipment has been returned?")) return;
  const token = localStorage.getItem("rentmateToken");
  try {
    setProcessingReservationId(rentalId);
    const response = await fetch(`${API_URL}/rentals/${rentalId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: "Returned" })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Unable to confirm return.");
    window.alert(data.message || "Return confirmed.");
    await loadOwnerRentals();
    await loadEquipment();
  } catch (error) {
    window.alert(error.message);
  } finally {
    setProcessingReservationId("");
  }
}

async function handleOwnerReservationDecision(reservationId, status) {
  const action = status === "Approved" ? "approve" : "reject";

  if (!window.confirm(`Are you sure you want to ${action} this request?`)) {
    return;
  }

  const token = localStorage.getItem("rentmateToken");

  if (!token) {
    window.alert("Please log in again. Your session token was not found.");
    return;
  }

  try {
    setProcessingReservationId(reservationId);

    const response = await fetch(`${API_URL}/reservations/${reservationId}/decision`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ status })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || `Unable to ${action} request.`);
    }

    window.alert(data.message || `Request ${status.toLowerCase()}.`);
    await loadOwnerReservations();
  } catch (error) {
    window.alert(error.message);
  } finally {
    setProcessingReservationId("");
  }
}
  async function handleOwnerCheckout(reservationId) {
  const token = localStorage.getItem("rentmateToken");

  if (!token) {
    window.alert("Please log in again. Your session token was not found.");
    return;
  }

  try {
    setProcessingReservationId(reservationId);
    setSelectedCheckoutReservation("");

    const response = await fetch(`${API_URL}/rentals`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ reservationId })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Unable to check out this reservation.");
    }

    window.alert("Equipment checked out. The rental is now active.");
    await loadOwnerReservations();
    await loadOwnerRentals();
  } catch (error) {
  setCheckoutError(error.message || "Unable to check out this reservation.");
  } finally {
    setProcessingReservationId("");
  }
}

  // Initial loading and automatic refresh
  useEffect(() => {
    const refreshData = () => {
      loadEquipment();
      loadReservations();
      loadOwnerReservations();
      loadOwnerRentals();
      reloadCustomerRentals();
    };
    refreshData();
    window.addEventListener("focus", refreshData);
    const refreshInterval = setInterval(refreshData, 30000);
    return () => {
      window.removeEventListener("focus", refreshData);
      clearInterval(refreshInterval);
    };
  }, [customerId]);

  // Cancel reservation
  async function handleCancelReservation(reservationId) {
    const confirmCancel = window.confirm(
      "Are you sure you want to cancel this reservation?"
    );

    if (!confirmCancel) return;

    try {
      const response = await fetch(
        `${API_URL}/reservations/${reservationId}/cancel`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("rentmateToken")}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel reservation.");
      }

      alert("Reservation cancelled successfully!");
      await loadReservations();
    } catch (error) {
      alert(error.message);
    }
  }

  // Submit reservation
  async function submitReservation(e) {
  e.preventDefault();

  const token = localStorage.getItem("rentmateToken");

  if (!token) {
    alert("Please log in again. Your session token was not found.");
    return;
  }

  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const totalDays = Math.ceil((end - start) / 86400000);

  if (!selected || totalDays < 1) {
    alert("Please select valid rental dates.");
    return;
  }

  if (!customerId) {
    alert("Customer account information is missing. Please log in again.");
    return;
  }

  const totalPrice = totalDays * Number(selected.pricePerDay);

  try {
    const response = await fetch(`${API_URL}/reservations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        customerId,
        equipmentId: selected._id,
        reservationDate: new Date().toISOString(),
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        totalDays,
        totalPrice,
        status: "Pending"
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 409) {
        await loadEquipment();
        setSelected(null);
      }
      throw new Error(data.message || "Reservation failed.");
    }

    alert("Reservation submitted successfully!");

    setSelected(null);
    setStartDate("");
    setEndDate("");

    await loadReservations();
  } catch (error) {
    alert(error.message);
  }
}

  // Submit customer damage report
  async function submitDamageReport(e) {
    e.preventDefault();

    if (!selectedRental || !damageDescription.trim()) {
      alert("Please select equipment and describe the damage.");
      return;
    }

    const rental = activeRentals.find(
      (item) => item._id === selectedRental
    );

    if (!rental || !rental.equipmentId?._id) {
      alert("Please select a valid active rental.");
      return;
    }

    try {
      setSubmittingDamage(true);

      const response = await fetch(`${API_URL}/damage-reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          rentalId: rental._id,
          customerId,
          equipmentId: rental.equipmentId._id,
          damageDescription: damageDescription.trim(),
          severity: "Moderate",
          repairCost: 0,
          reportDate: new Date().toISOString(),
          status: "Pending"
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit damage report.");
      }

      alert("Damage report submitted successfully!");

      setSelectedRental("");
      setDamageDescription("");

      const reportsResponse = await fetch(
        `${API_URL}/damage-reports/customer/${customerId}`
      );

      if (reportsResponse.ok) {
        const reportsData = await reportsResponse.json();
        setDamageReports(reportsData);
      }
    } catch (error) {
      console.error("Damage report submission error:", error);
      alert(error.message);
    } finally {
      setSubmittingDamage(false);
    }
  }

  // Add equipment
  async function submitEquipment(e) {
    e.preventDefault();
    setSubmittingEquipment(true);
    setEquipmentMessage("");

    try {
      const token = localStorage.getItem("rentmateToken");

      const response = await fetch(`${API_URL}/equipment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...newEquipment,
          pricePerDay: Number(newEquipment.pricePerDay),
          quantity: Number(newEquipment.quantity)
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Could not add equipment.");
      }

      setEquipmentMessage("Equipment added successfully.");

      setNewEquipment({
        equipmentName: "",
        category: "Camera",
        description: "",
        pricePerDay: "",
        quantity: "",
        condition: "Good"
      });

      await loadEquipment();
    } catch (error) {
      setEquipmentMessage(error.message);
    } finally {
      setSubmittingEquipment(false);
    }
  }

  // Load damage reports
  useEffect(() => {
    let isMounted = true;

    async function loadDamageReports() {
      try {
        const response = await fetch(
          `${API_URL}/damage-reports/customer/${customerId}`
        );

        if (!response.ok) {
          throw new Error("Failed to load damage reports.");
        }

        const data = await response.json();

        if (isMounted) {
          setDamageReports(data);
        }
      } catch (error) {
        console.error("Error loading damage reports:", error);
      } finally {
        if (isMounted) {
          setLoadingDamageReports(false);
        }
      }
    }

    loadDamageReports();

    const refreshInterval = setInterval(loadDamageReports, 30000);

    return () => {
      isMounted = false;
      clearInterval(refreshInterval);
    };
  }, [customerId]);

  const categoryOptions = ["All", "Camera", "Drone", "Lenses", "Lighting", "Accessories", "Audio", "Other"];
  const getEquipmentCategory = (item) => {
    return categoryOptions.includes(item.category) ? item.category : "";
  };

  const filteredEquipment = equipment
    .filter((item) => {
      const searchText = `${item.equipmentName || ""} ${item.category || ""} ${item.description || ""}`.toLowerCase();
      const matchesSearch = searchText.includes(equipmentSearch.trim().toLowerCase());
      const matchesCategory = equipmentCategory === "All" || getEquipmentCategory(item) === equipmentCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (equipmentSort === "price-low") return Number(a.pricePerDay) - Number(b.pricePerDay);
      if (equipmentSort === "price-high") return Number(b.pricePerDay) - Number(a.pricePerDay);
      return new Date(b.createdAt || b.updatedAt || 0) - new Date(a.createdAt || a.updatedAt || 0);
    });

  return (
    <div className="customer-portal">
      <div className="customer-layout">
        <aside className="customer-sidebar">
          <div className="customer-brand">
            <div className="brand-icon">
              <Camera />
            </div>
            <div>
              Rent<span>Mate</span>
            </div>
          </div>

          <p className="customer-sidebar-label">MAIN MENU</p>

          <nav className="customer-sidebar-nav" aria-label="Customer navigation">
            <button
              type="button"
              className={currentPage === "dashboard" ? "active" : ""}
              onClick={() => setCurrentPage("dashboard")}
            >
              <Package size={18} />
              <span>Available Equipment</span>
            </button>

            <button
              type="button"
              className={currentPage === "reservations" ? "active" : ""}
              onClick={() => setCurrentPage("reservations")}
            >
              <CalendarDays size={18} />
              <span>My Reservations</span>
            </button>

            <button
              type="button"
              className={currentPage === "history" ? "active" : ""}
              onClick={() => setCurrentPage("history")}
            >
              <ClipboardList size={18} />
              <span>Rental History</span>
            </button>

            <button
              type="button"
              className={currentPage === "reportDamage" ? "active" : ""}
              onClick={() => setCurrentPage("reportDamage")}
            >
              <AlertTriangle size={18} />
              <span>Report Damage</span>
            </button>

            <button
              type="button"
              className={currentPage === "myReports" ? "active" : ""}
              onClick={() => setCurrentPage("myReports")}
            >
              <ClipboardList size={18} />
              <span>My Reports</span>
            </button>
          </nav>

          <div className="customer-sidebar-account">
            <div className="customer-sidebar-user">
              <div className="customer-sidebar-avatar">
                {(user.firstName || "C").charAt(0).toUpperCase()}
              </div>
              <div>
                <strong>{user.firstName} {user.lastName || ""}</strong>
                <span>Customer</span>
              </div>
            </div>

            <button
              type="button"
              className="customer-sidebar-logout"
              onClick={onLogout}
            >
              <LogOut size={16} />
              <span>Log out</span>
            </button>
          </div>
        </aside>

      <main className="customer-content">
        {/* Available Equipment */}
        {currentPage === "dashboard" && (
          <section className="customer-section">
            <div className="customer-marketplace-hero">
              <div>
                <span>THE RENTMATE COLLECTION</span>
                <h1>Great equipment. Endless possibilities.</h1>
                <p>Explore equipment for your next creative project.</p>
              </div>
              {equipment[0]?.image && (
                <img
                  src={equipment[0].image}
                  alt={equipment[0].equipmentName || "Available rental equipment"}
                />
              )}
            </div>

            <div className="customer-section-heading">
              <div>
                <h2>Available Equipment</h2>
                <p>Find the equipment you need for your next project.</p>
              </div>
              <Package />
            </div>

            <div className="equipment-toolbar">
              <label className="equipment-search">
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  value={equipmentSearch}
                  onChange={(e) => setEquipmentSearch(e.target.value)}
                  placeholder="Search cameras, lenses, lights..."
                  aria-label="Search equipment"
                />
                {equipmentSearch && (
                  <button
                    type="button"
                    className="equipment-search-clear"
                    onClick={() => setEquipmentSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </label>

              <label className="equipment-sort">
                <ArrowUpDown size={16} aria-hidden="true" />
                <select
                  value={equipmentSort}
                  onChange={(e) => setEquipmentSort(e.target.value)}
                  aria-label="Sort equipment"
                >
                  <option value="newest">Newest</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            </div>

            <div className="equipment-category-chips" aria-label="Filter by category">
              {categoryOptions.map((category) => (
                <button
                  type="button"
                  key={category}
                  className={equipmentCategory === category ? "active" : ""}
                  onClick={() => setEquipmentCategory(category)}
                  aria-pressed={equipmentCategory === category}
                >
                  {category}
                </button>
              ))}
            </div>

            {loading ? (
              <p className="equipment-loading">Loading equipment...</p>
            ) : filteredEquipment.length === 0 ? (
              <div className="equipment-empty-state">
                <div className="equipment-empty-icon">
                  <Package size={28} />
                </div>
                <h3>
                  {equipment.length === 0
                    ? "Nothing to rent right now. Check back soon."
                    : "No equipment matches your filters."}
                </h3>
                {equipment.length > 0 && (
                  <>
                    <p>Try another search or category.</p>
                    <button
                      type="button"
                      className="equipment-clear-filters"
                      onClick={() => {
                        setEquipmentSearch("");
                        setEquipmentCategory("All");
                        setEquipmentSort("newest");
                      }}
                    >
                      Clear filters
                    </button>
                  </>
                )}
              </div>
            ) : (
              <>
                <p className="equipment-results-count">
                  {filteredEquipment.length} {filteredEquipment.length === 1 ? "item" : "items"} available
                </p>
                <div className="customer-equipment-grid">
                  {filteredEquipment.map((item) => (
                    <article className="customer-equipment-card" key={item._id}>
                      <div className="equipment-card-image-wrap">
                        {item.image ? (
                          <img
                            className="customer-equipment-photo"
                            src={item.image}
                            alt={item.equipmentName || "Equipment"}
                          />
                        ) : (
                          <div className="customer-equipment-icon">
                            <Camera size={30} />
                          </div>
                        )}
                        <span className="equipment-category-badge">
                          {item.category || "Other"}
                        </span>
                      </div>

                      <div className="equipment-card-details">
                        <h3>{item.equipmentName}</h3>
                        <strong className="equipment-card-price">
                          ₱{Number(item.pricePerDay).toLocaleString()} <span>/ day</span>
                        </strong>
                        <p className="equipment-availability">
                          <span aria-hidden="true" />
                          {Number(item.availableQuantity ?? item.quantity ?? 0)} available
                        </p>
                        <button type="button" onClick={() => setSelected(item)}>
                          Rent this item
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* Add Equipment */}
        {currentPage === "addEquipment" && (
          <section className="customer-section">
            <div className="customer-section-heading">
              <div>
                <h2>Add Equipment</h2>
                <p>List your equipment for other customers to rent.</p>
              </div>
              <Package />
            </div>

            <form className="customer-booking" onSubmit={submitEquipment}>
              <label>
                Equipment name
                <input
                  value={newEquipment.equipmentName}
                  onChange={(e) =>
                    setNewEquipment({
                      ...newEquipment,
                      equipmentName: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={newEquipment.category}
                  onChange={(e) =>
                    setNewEquipment({
                      ...newEquipment,
                      category: e.target.value
                    })
                  }
                  required
                >
                  {categoryOptions.filter(category => category !== "All").map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>

              <label>
                Description
                <textarea
                  rows="3"
                  value={newEquipment.description}
                  onChange={(e) =>
                    setNewEquipment({
                      ...newEquipment,
                      description: e.target.value
                    })
                  }
                />
              </label>

              <label>
                Rental price per day (₱)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newEquipment.pricePerDay}
                  onChange={(e) =>
                    setNewEquipment({
                      ...newEquipment,
                      pricePerDay: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={newEquipment.quantity}
                  onChange={(e) =>
                    setNewEquipment({
                      ...newEquipment,
                      quantity: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                Condition
                <select
                  value={newEquipment.condition}
                  onChange={(e) =>
                    setNewEquipment({
                      ...newEquipment,
                      condition: e.target.value
                    })
                  }
                >
                  <option value="New">New</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </label>

              {equipmentMessage && <p>{equipmentMessage}</p>}

              <button
                type="submit"
                className="rentmate-action-btn"
                disabled={submittingEquipment}
              >
                {submittingEquipment ? "Adding equipment..." : "Add Equipment"}
              </button>
            </form>
          </section>
        )}

        {/* My Listings */}
        {currentPage === "myListings" && (
          <section className="customer-section">
            <div className="customer-section-heading">
              <div>
                <h2>My Listings</h2>
                <p>Equipment you have listed for other customers to rent.</p>
              </div>
              <Package />
            </div>

            {loading ? (
              <p>Loading your listings...</p>
            ) : allEquipment.filter((item) => {
                const ownerId = item.ownerId?._id || item.ownerId;
                return String(ownerId) === String(customerId);
              }).length === 0 ? (
              <p>You haven't listed any equipment yet.</p>
            ) : (
              <div className="customer-equipment-grid">
                {allEquipment
                  .filter((item) => {
                    const ownerId = item.ownerId?._id || item.ownerId;
                    return String(ownerId) === String(customerId);
                  })
                  .map((item) => (
                    <article
                      className="customer-equipment-card"
                      key={item._id}
                    >
                      {item.image ? (
                        <img
                          className="customer-equipment-photo"
                          src={item.image}
                          alt={item.equipmentName || "Equipment"}
                          style={{
                            width: "100%",
                            height: "180px",
                            objectFit: "cover",
                            borderRadius: "12px",
                            display: "block",
                          }}
                        />
                      ) : (
                        <div className="customer-equipment-icon">
                          <Camera size={30} />
                        </div>
                      )}

                      <span>{item.category}</span>
                      <h3>{item.equipmentName}</h3>

                      <strong>
                        ₱{Number(item.pricePerDay).toLocaleString()} / day
                      </strong>

                      <p>Quantity: {item.quantity}</p>
                      <p>Status: {item.status}</p>

                      <div className="customer-reservation-actions">
                        <button onClick={() => handleEditListing(item)}>
                          Edit
                        </button>
                        <button
                          className="customer-cancel"
                          onClick={() => handleDeleteListing(item._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
              </div>
            )}
          </section>
        )}

        {/* Incoming Requests */}
        {currentPage === "incomingRequests" && (
          <section className="customer-section">
            <div className="customer-section-heading">
              <div>
                <h2>Incoming Requests</h2>
                <p>Review requests for equipment you have listed.</p>
              </div>
              <CalendarDays />
            </div>

            {loadingOwnerReservations ? (
              <p>Loading incoming requests...</p>
            ) : ownerReservations.length === 0 ? (
              <p>You don't have any reservation requests yet.</p>
            ) : (
              <div className="customer-reservations">
                {ownerReservations.map((item) => (
                  <article className="customer-reservation-card" key={item._id}>
                    <div>
                      <h3>{item.equipmentId?.equipmentName || "Equipment"}</h3>

                      <p>
                        Renter: {" "}
                        {[
                          item.customerId?.firstName,
                          item.customerId?.lastName
                        ].filter(Boolean).join(" ") || "Customer"}
                      </p>

                      {item.customerId?.email && (
                        <p>Email: {item.customerId.email}</p>
                      )}

                      <p>
                        Start: {" "}
                        {item.startDate
                          ? new Date(item.startDate).toLocaleDateString()
                          : "Not recorded"}
                      </p>

                      <p>
                        End: {" "}
                        {item.endDate
                          ? new Date(item.endDate).toLocaleDateString()
                          : "Not recorded"}
                      </p>

                      <strong>
                        Total: ₱{Number(item.totalPrice || 0).toLocaleString()}
                      </strong>
                    </div>

                    <div className="customer-reservation-actions">
                      <span
                        className={`reservation-status ${item.status?.toLowerCase()}`}
                      >
                        {item.status}
                      </span>

                      {item.status === "Pending" && (
                        <>
                          <button
                            disabled={processingReservationId === item._id}
                            onClick={() =>
                              handleOwnerReservationDecision(item._id, "Approved")
                            }
                          >
                            {processingReservationId === item._id
                              ? "Processing..."
                              : "Approve"}
                          </button>

                          <button
                            className="customer-cancel"
                            disabled={processingReservationId === item._id}
                            onClick={() =>
                              handleOwnerReservationDecision(item._id, "Rejected")
                            }
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {item.status === "Approved" && (
                        <button
                          disabled={processingReservationId === item._id}
                          onClick={() => setSelectedCheckoutReservation(item._id)}
                        >
                          {processingReservationId === item._id
                            ? "Checking Out..."
                            : "Check Out"}
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="customer-section-heading" style={{ marginTop: "2rem" }}>
              <div>
                <h2>Return Requests</h2>
                <p>Confirm when renters have returned your equipment.</p>
              </div>
            </div>
            {ownerRentals.filter((rental) => rental.returnRequested && ["Active", "Overdue"].includes(rental.status)).length === 0 ? (
              <p>No pending return requests.</p>
            ) : (
              <div className="customer-reservations">
                {ownerRentals.filter((rental) => rental.returnRequested && ["Active", "Overdue"].includes(rental.status)).map((rental) => (
                  <article className="customer-reservation-card" key={rental._id}>
                    <div>
                      <h3>{rental.equipmentId?.equipmentName || "Equipment"}</h3>
                      <p>Renter: {[rental.customerId?.firstName, rental.customerId?.lastName].filter(Boolean).join(" ") || "Customer"}</p>
                      <p>Status: Return requested</p>
                    </div>
                    <div className="customer-reservation-actions">
                      <button disabled={processingReservationId === rental._id} onClick={() => handleOwnerConfirmReturn(rental._id)}>
                        {processingReservationId === rental._id ? "Confirming..." : "Confirm Return"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* My Reservations */}
        {currentPage === "reservations" && (
          <section className="customer-section">
            <div className="customer-section-heading">
              <div>
                <h2>My Reservations</h2>
                <p>Track the status of your rental requests.</p>
              </div>
              <CalendarDays />
            </div>

            {loadingReservations ? (
              <p>Loading reservations...</p>
            ) : reservations.length === 0 ? (
              <p>You haven't submitted any reservations yet.</p>
            ) : (
              <div className="customer-reservations">
                {reservations.map((item) => {
                  const rental = activeRentals.find(
                    (rental) =>
                      String(rental.reservationId?._id || rental.reservationId) ===
                      String(item._id)
                  );

                  const canReturnEarly =
                    rental &&
                    rental.status === "Active" &&
                    new Date(rental.dueDate) > new Date();

                  return (
                    <article
                      className="customer-reservation-card"
                      key={item._id}
                    >
                      <div>
                        <h3>
                          {item.equipmentId?.equipmentName || "Equipment"}
                        </h3>

                        <p>
                          Start: {new Date(item.startDate).toLocaleDateString()}
                        </p>

                        <p>
                          End: {new Date(item.endDate).toLocaleDateString()}
                        </p>

                        <strong>
                          Total: ₱{Number(item.totalPrice).toLocaleString()}
                        </strong>
                      </div>

                      <div className="customer-reservation-actions">
                      <span
                        className={`reservation-status ${
                          rental?.returnRequested
                            ? "return-requested"
                            : item.status?.toLowerCase().replace(/\s+/g, "-")
                        }`}
                      >
                        {rental?.returnRequested
                          ? "Return Requested"
                          : item.status}
                      </span>

                      {item.status === "Pending" && (
                        <button
                          className="customer-cancel"
                          onClick={() => handleCancelReservation(item._id)}
                        >
                          Cancel Reservation
                        </button>
                      )}

                      {item.status === "Checked In" && rental && (
                        <>
                          {rental.returnRequested ? (
                            <p className="return-request-message">
                              Waiting for admin to confirm your return.
                            </p>
                          ) : canReturnEarly ? (
                            <button
                              type="button"
                              className="customer-return-btn"
                              disabled={processingReservationId === rental._id}
                              onClick={() => handleRequestEarlyReturn(rental._id)}
                            >
                              {processingReservationId === rental._id
                                ? "Submitting..."
                                : "Return Early"}
                            </button>
                          ) : null}
                        </>
                      )}
                    </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Rental History */}
        {currentPage === "history" && (
          <section className="customer-section">
            <div className="customer-section-heading">
              <div>
                <h2>My Rental History</h2>
                <p>View your previously completed rentals.</p>
              </div>
              <ClipboardList />
            </div>

            <h3>Active Rentals</h3>
            {!loadingRentalHistory && rentalLoadError && (
              <p role="alert">Unable to refresh your rentals: {rentalLoadError}</p>
            )}
            {loadingRentalHistory ? (
              <p>Loading rentals...</p>
            ) : activeRentals.length === 0 ? (
              rentalLoadError ? null : <p>You have no active rentals.</p>
            ) : (
              <div className="customer-reservations">
                {activeRentals.map((rental) => (
                  <article className="customer-reservation-card" key={rental._id}>
                    <div>
                      <h3>{rental.equipmentId?.equipmentName || "Equipment"}</h3>
                      <p>Checkout date: {rental.checkOutDate ? new Date(rental.checkOutDate).toLocaleDateString() : "Not recorded"}</p>
                      <p>Due date: {rental.dueDate ? new Date(rental.dueDate).toLocaleDateString() : "Not recorded"}</p>
                      <p>Rental duration: {Number(rental.rentalDays || 0)} day(s)</p>
                      <strong>Total: ₱{Number(rental.totalAmount || 0).toLocaleString()}</strong>
                      <p>Status: {rental.status}</p>
                    </div>
                    <div className="customer-reservation-actions">
                      {rental.returnRequested ? (
                        <span className="reservation-status pending">Return Requested</span>
                      ) : rental.status === "Active" && new Date(rental.dueDate) > new Date() ? (
                        <button className="customer-return-btn" disabled={processingReservationId === rental._id} onClick={() => handleRequestEarlyReturn(rental._id)}>
                          {processingReservationId === rental._id ? "Submitting..." : "Request Early Return"}
                        </button>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            )}

            <h3 style={{ marginTop: "2rem" }}>Completed Rentals</h3>
            {loadingRentalHistory ? (
              <p>Loading rental history...</p>
            ) : rentalHistory.length === 0 ? (
              rentalLoadError ? null : <p>You don't have any completed rentals yet.</p>
            ) : (
              <div className="customer-reservations">
                {rentalHistory.map((rental) => (
                  <article
                    className="customer-reservation-card"
                    key={rental._id}
                  >
                    <div>
                      <h3>
                        {rental.equipmentId?.equipmentName || "Equipment"}
                      </h3>

                      <p>
                        Checkout:{" "}
                        {rental.checkOutDate
                          ? new Date(rental.checkOutDate).toLocaleDateString()
                          : "Not recorded"}
                      </p>

                      <p>
                        Due date:{" "}
                        {rental.dueDate
                          ? new Date(rental.dueDate).toLocaleDateString()
                          : "Not recorded"}
                      </p>

                      <p>
                        Return date:{" "}
                        {rental.actualReturnDate
                          ? new Date(
                              rental.actualReturnDate
                            ).toLocaleDateString()
                          : "Not recorded"}
                      </p>

                      <strong>
                        Total: ₱
                        {Number(rental.totalAmount || 0).toLocaleString()}
                      </strong>
                    </div>

                    <div className="customer-reservation-actions">
                      <span className="reservation-status approved">
                        Returned
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Report Damage */}
        {currentPage === "reportDamage" && (
          <section className="customer-section">
            <div className="customer-section-heading">
              <div>
                <h2>Report Damaged Equipment</h2>
                <p>Let us know if an item you rented has been damaged.</p>
              </div>
              <AlertTriangle />
            </div>

            {loadingRentalHistory ? (
              <p>Loading your active rentals...</p>
            ) : activeRentals.length === 0 ? (
              <p>You don't have any active rentals to report.</p>
            ) : (
              <form
                onSubmit={submitDamageReport}
                className="customer-booking"
              >
                <label>
                  Equipment
                  <select
                    value={selectedRental}
                    onChange={(e) => setSelectedRental(e.target.value)}
                    required
                  >
                    <option value="">Select your active rental</option>

                    {activeRentals.map((rental) => (
                      <option key={rental._id} value={rental._id}>
                        {rental.equipmentId?.equipmentName || "Equipment"}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Damage description
                  <textarea
                    rows="4"
                    value={damageDescription}
                    onChange={(e) => setDamageDescription(e.target.value)}
                    placeholder="Describe the damage..."
                    required
                  />
                </label>

                <button type="submit" disabled={submittingDamage}>
                  {submittingDamage
                    ? "Submitting..."
                    : "Submit Damage Report"}
                </button>
              </form>
            )}
          </section>
        )}

        {/* My Damage Reports */}
        {currentPage === "myReports" && (
          <section className="customer-section">
            <div className="customer-section-heading">
              <div>
                <h2>My Damage Reports</h2>
                <p>Track the status of your submitted reports.</p>
              </div>
              <ClipboardList />
            </div>

            {loadingDamageReports ? (
              <p>Loading damage reports...</p>
            ) : damageReports.length === 0 ? (
              <p>You haven't submitted any damage reports yet.</p>
            ) : (
              <div className="customer-reservations">
                {damageReports.map((report) => (
                  <article
                    className="customer-reservation-card"
                    key={report._id}
                  >
                    <div>
                      <h3>
                        {report.equipmentId?.equipmentName || "Equipment"}
                      </h3>

                      <p>{report.damageDescription}</p>

                      <p>
                        Submitted:{" "}
                        {report.reportDate
                          ? new Date(report.reportDate).toLocaleDateString()
                          : "Not recorded"}
                      </p>

                      <p>Severity: {report.severity}</p>
                    </div>

                    <div className="customer-reservation-actions">
                      <span
                        className={`reservation-status ${report.status
                          ?.toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {report.status}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Edit Listing Modal */}
        {editingListing && (
          <div
            className="listing-modal-overlay"
            onClick={() => setEditingListing(null)}
          >
            <form
              className="listing-modal"
              onSubmit={handleSaveListing}
              onClick={(e) => e.stopPropagation()}
            >
              <h2>Edit Listing</h2>

              <label htmlFor="edit-equipment-name">Equipment name</label>
              <input
                id="edit-equipment-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />

              <label htmlFor="edit-equipment-price">Price per day (₱)</label>
              <input
                id="edit-equipment-price"
                type="number"
                min="0.01"
                step="0.01"
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                required
              />

              <label htmlFor="edit-equipment-quantity">Total quantity</label>
              <input
                id="edit-equipment-quantity"
                type="number"
                min="1"
                step="1"
                value={editQuantity}
                onChange={(e) => setEditQuantity(e.target.value)}
                required
              />

              <div className="listing-modal-actions">
                <button
                  type="button"
                  onClick={() => setEditingListing(null)}
                  disabled={savingListing}
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingListing}>
                  {savingListing ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        )}

                {/* Booking Modal */}
        {selected && (
          <div
            className="booking-modal-overlay"
            onClick={() => setSelected(null)}
          >
            <section
              className="customer-booking"
              onClick={(e) => e.stopPropagation()}
            >
              <h2>Rent {selected.equipmentName}</h2>

              <p>
                Daily price: ₱
                {Number(selected.pricePerDay).toLocaleString()}
              </p>

              <form onSubmit={submitReservation}>
                <label>
                  Rental start date
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </label>

                <label>
                  Rental end date
                  <input
                    type="date"
                    min={startDate || new Date().toISOString().slice(0, 10)}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </label>

                <button type="submit" className="rentmate-action-btn">
                  <CalendarDays size={16} />
                  Submit reservation
                </button>

                <button
                  type="button"
                  className="customer-cancel"
                  onClick={() => {
                    setSelected(null);
                    setStartDate("");
                    setEndDate("");
                  }}
                >
                  Cancel
                </button>
              </form>
            </section>
          </div>
        )}

        {/* Check Out Confirmation Modal */}
        {selectedCheckoutReservation && (
          <div
            className="listing-modal-overlay"
            onClick={() => {
              if (processingReservationId !== selectedCheckoutReservation) {
                setSelectedCheckoutReservation("");
              }
            }}
          >
            <section
              className="listing-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <h2>Confirm Check Out</h2>
              <p>Check out this equipment to the renter?</p>

              <div className="listing-modal-actions">
                <button
                  type="button"
                  onClick={() => setSelectedCheckoutReservation("")}
                  disabled={
                    processingReservationId === selectedCheckoutReservation
                  }
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleOwnerCheckout(selectedCheckoutReservation)
                  }
                  disabled={
                    processingReservationId === selectedCheckoutReservation
                  }
                >
                  {processingReservationId === selectedCheckoutReservation
                    ? "Checking Out..."
                    : "Confirm Check Out"}
                </button>
              </div>
            </section>
          </div>
        )}        
        
        {/* Check Out Error Modal */}
        {checkoutError && (
          <div
            className="listing-modal-overlay"
            onClick={() => setCheckoutError("")}
          >
            <section
              className="listing-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <h2>Unable to Check Out</h2>
              <p>{checkoutError}</p>

              <div className="listing-modal-actions">
                <button
                  type="button"
                  onClick={() => setCheckoutError("")}
                >
                  OK
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
      </div>
    </div>
  );
}