import { useState } from "react";
import { Camera } from "lucide-react";
import "./styles/login.css";

const API_URL = "http://localhost:5000/api";

function LoginPage({ onLogin }) {
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function switchForm(createAccount) {
    setIsCreatingAccount(createAccount);
    setError("");
    setSuccess("");
    setPassword("");
  }

  async function submitLogin(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await onLogin(email, password);
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function submitRegistration(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/users/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          password
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to create account.");
      }

      setSuccess("Account created. You can now sign in.");
      setIsCreatingAccount(false);
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setPassword("");
    } catch (err) {
      setError(err.message || "Unable to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-icon">
            <Camera size={25} />
          </div>
          <div>
            Rent<span>Mate</span>
          </div>
        </div>

        <span className="section-label">RENTAL MANAGEMENT SYSTEM</span>

        <h1>{isCreatingAccount ? "Create an account" : "Welcome back"}</h1>

        <p className="login-subtitle">
          {isCreatingAccount
            ? "Create your customer account to get started."
            : "Sign in to manage your rental business."}
        </p>

        <form
          onSubmit={isCreatingAccount ? submitRegistration : submitLogin}
          className="login-form"
        >
          {isCreatingAccount && (
            <>
              <label htmlFor="signup-first-name">First name</label>
              <input
                id="signup-first-name"
                type="text"
                autoComplete="given-name"
                placeholder="Enter your first name"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                required
              />

              <label htmlFor="signup-last-name">Last name</label>
              <input
                id="signup-last-name"
                type="text"
                autoComplete="family-name"
                placeholder="Enter your last name"
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                required
              />
            </>
          )}

          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          {isCreatingAccount && (
            <>
              <label htmlFor="signup-phone">Phone number</label>
              <input
                id="signup-phone"
                type="tel"
                autoComplete="tel"
                placeholder="Enter your phone number"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                required
              />
            </>
          )}

          <label htmlFor="login-password">Password</label>
          <div className="password-field">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete={
                isCreatingAccount ? "new-password" : "current-password"
              }
              placeholder={
                isCreatingAccount ? "Create a password" : "Enter your password"
              }
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {error && <p className="login-error">{error}</p>}
          {success && <p className="login-success">{success}</p>}

          <button className="login-submit" type="submit" disabled={loading}>
            {loading
              ? isCreatingAccount
                ? "Creating account..."
                : "Signing in..."
              : isCreatingAccount
                ? "Create Account"
                : "Sign in"}
          </button>
        </form>

        <p className="login-footer">
          {isCreatingAccount ? "Already have an account?" : "New to RentMate?"}{" "}
          <button
            type="button"
            className="login-link"
            onClick={() => switchForm(!isCreatingAccount)}
          >
            {isCreatingAccount ? "Sign in" : "Create New Account"}
          </button>
        </p>

        <p className="login-footer">RentMate Equipment Rental Management</p>
      </div>
    </div>
  );
}

export default LoginPage;