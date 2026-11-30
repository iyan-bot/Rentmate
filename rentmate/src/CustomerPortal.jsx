
import { useEffect, useState } from "react";
import {
  Camera,
  LogOut,
  Package,
  CalendarDays,
  ClipboardList,
  AlertTriangle
} from "lucide-react";
import "./CustomerPortal.css";

const API_URL = "http://localhost:5000/api";

export default function CustomerPortal({ user, onLogout }) {
  const [equipment, setEquipment] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [rentalHistory, setRentalHistory] = useState([]);
  const [activeRentals, setActiveRentals] = useState([]);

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

  // Load available equipment
  async function loadEquipment() {
    try {
      const response = await fetch(`${API_URL}/equipment`);

      if (!response.ok) {
        throw new Error("Unable to load equipment");
      }

      const data = await response.json();

      setEquipment(
        data.filter(item =>
          item.status === "Available" &&
          Number(item.availableQuantity ?? item.quantity ?? 0) > 0
        )
      );
    } catch (error) {
      console.error("Equipment loading error:", error);
    } finally {
      setLoading(false);
    }
  }

  // Load customer reservations
  async function loadReservations() {
    try {
      const customerId = user.id || user._id;

      const response = await fetch(
        `${API_URL}/reservations/customer/${customerId}`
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

  // Initial equipment loading and automatic refresh
  useEffect(() => {
    let isMounted = true;

    async function initialLoad() {
      try {
        const response = await fetch(`${API_URL}/equipment`);

        if (!response.ok) {
          throw new Error("Unable to load equipment");
        }

        const data = await response.json();

        if (isMounted) {
          setEquipment(
            data.filter(item =>
              item.status === "Available" &&
              Number(item.availableQuantity ?? item.quantity ?? 0) > 0
            )
          );
        }
      } catch (error) {
        console.error("Equipment loading error:", error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    initialLoad();

    const handleFocus = () => {
      loadEquipment();
      loadReservations();
    };

    window.addEventListener("focus", handleFocus);

    const refreshInterval = setInterval(() => {
      loadEquipment();
      loadReservations();
    }, 30000);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", handleFocus);
      clearInterval(refreshInterval);
    };
  }, []);

  // Load reservations when customer changes
  useEffect(() => {
    loadReservations();
  }, [user.id, user._id]);

  // Load customer's rentals
  useEffect(() => {
    let isMounted = true;

    async function fetchRentalHistory() {
      try {
        const customerId = user.id || user._id;

        const response = await fetch(
          `${API_URL}/rentals/customer/${customerId}`
        );

        if (!response.ok) {
          throw new Error("Unable to load rental history.");
        }

        const data = await response.json();

        if (isMounted) {
          setRentalHistory(
            data.filter(rental => rental.status === "Returned")
          );

          setActiveRentals(
            data.filter(rental =>
              ["Active", "Overdue"].includes(rental.status)
            )
          );
        }
      } catch (error) {
        console.error("Rental history error:", error);
      } finally {
        if (isMounted) {
          setLoadingRentalHistory(false);
        }
      }
    }

    fetchRentalHistory();

    return () => {
      isMounted = false;
    };
  }, [user.id, user._id]);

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
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            customerId: user.id || user._id
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to cancel reservation."
        );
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

    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);
    const totalDays = Math.ceil((end - start) / 86400000);

    if (!selected || totalDays < 1) {
      alert("Please select valid rental dates.");
      return;
    }

    const totalPrice = totalDays * Number(selected.pricePerDay);

    try {
      const response = await fetch(`${API_URL}/reservations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          customerId: user.id || user._id,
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
      item => item._id === selectedRental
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
          customerId: user.id || user._id,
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
        throw new Error(
          data.message || "Failed to submit damage report."
        );
      }

      alert("Damage report submitted successfully!");

      setSelectedRental("");
      setDamageDescription("");

      const reportsResponse = await fetch(
        `${API_URL}/damage-reports/customer/${user.id || user._id}`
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
  useEffect(() => {
  async function loadDamageReports() {
    try {
      const customerId = user.id || user._id;

      const response = await fetch(
        `${API_URL}/damage-reports/customer/${customerId}`
      );

      if (!response.ok) {
        throw new Error("Failed to load damage reports.");
      }

      const data = await response.json();
      setDamageReports(data);
    } catch (error) {
      console.error("Error loading damage reports:", error);
    } finally {
      setLoadingDamageReports(false);
    }
  }

  loadDamageReports();
}, [user]);

  return (
    <div className="customer-portal">
      <header className="customer-header">
        <div className="customer-brand">
          <div className="brand-icon">
            <Camera />
          </div>
          <div>Rent<span>Mate</span></div>
        </div>

        <div className="customer-account">
          <span>Welcome, {user.firstName}!</span>
          <button onClick={onLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      <main className="customer-content">
        <section className="customer-welcome">
          <span>RENTMATE RENTAL SHOP</span>
          <h1>Find the right equipment for your next project.</h1>
          <p>Browse available equipment and submit your rental request.</p>
        </section>

        {/* Available Equipment */}
        <section className="customer-section">
          <div className="customer-section-heading">
            <div>
              <h2>Available Equipment</h2>
              <p>Choose an item you want to rent.</p>
            </div>
            <Package />
          </div>

          {loading ? (
            <p>Loading equipment...</p>
          ) : equipment.length === 0 ? (
            <p>No available equipment at the moment.</p>
          ) : (
            <div className="customer-equipment-grid">
              {equipment.map(item => (
                <article
                  className="customer-equipment-card"
                  key={item._id}
                >
                  <div className="customer-equipment-icon">
                    <Camera size={30} />
                  </div>

                  <span>{item.category}</span>
                  <h3>{item.equipmentName}</h3>

                  <strong>
                    ₱{Number(item.pricePerDay).toLocaleString()} / day
                  </strong>

                  <button onClick={() => setSelected(item)}>
                    Rent this item
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* My Reservations */}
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
              {reservations.map(item => (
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
                      className={`reservation-status ${item.status?.toLowerCase()}`}
                    >
                      {item.status}
                    </span>

                    {item.status === "Pending" && (
                      <button
                        className="customer-cancel"
                        onClick={() => handleCancelReservation(item._id)}
                      >
                        Cancel Reservation
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Rental History */}
        <section className="customer-section">
          <div className="customer-section-heading">
            <div>
              <h2>My Rental History</h2>
              <p>View your previously completed rentals.</p>
            </div>
            <ClipboardList />
          </div>

          {loadingRentalHistory ? (
            <p>Loading rental history...</p>
          ) : rentalHistory.length === 0 ? (
            <p>You don't have any completed rentals yet.</p>
          ) : (
            <div className="customer-reservations">
              {rentalHistory.map(rental => (
                <article
                  className="customer-reservation-card"
                  key={rental._id}
                >
                  <div>
                    <h3>
                      {rental.equipmentId?.equipmentName || "Equipment"}
                    </h3>

                    <p>
                      Checkout: {rental.checkOutDate
                        ? new Date(rental.checkOutDate).toLocaleDateString()
                        : "Not recorded"}
                    </p>

                    <p>
                      Due date: {rental.dueDate
                        ? new Date(rental.dueDate).toLocaleDateString()
                        : "Not recorded"}
                    </p>

                    <p>
                      Return date: {rental.actualReturnDate
                        ? new Date(rental.actualReturnDate).toLocaleDateString()
                        : "Not recorded"}
                    </p>

                    <strong>
                      Total: ₱{Number(rental.totalAmount || 0).toLocaleString()}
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

        {/* Customer Damage Report */}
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
                  onChange={e => setSelectedRental(e.target.value)}
                  required
                >
                  <option value="">Select your active rental</option>

                  {activeRentals.map(rental => (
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
                  onChange={e => setDamageDescription(e.target.value)}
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

        {/* My Damage Reports */}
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
              {damageReports.map(report => (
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
                      className={`reservation-status ${report.status?.toLowerCase().replaceAll(" ", "-")}`}
                    >
                      {report.status}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Booking Modal */}
        {selected && (
          <div
            className="booking-modal-overlay"
            onClick={() => setSelected(null)}
          >
            <section
              className="customer-booking"
              onClick={e => e.stopPropagation()}
            >
              <h2>Rent {selected.equipmentName}</h2>

              <p>
                Daily price: ₱{Number(selected.pricePerDay).toLocaleString()}
              </p>

              <form onSubmit={submitReservation}>
                <label>
                  Rental start date
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    required
                  />
                </label>

                <label>
                  Rental end date
                  <input
                    type="date"
                    min={startDate || new Date().toISOString().slice(0, 10)}
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    required
                  />
                </label>

                <button type="submit">
                  <CalendarDays size={16} /> Submit reservation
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
      </main>
    </div>
  );
}
