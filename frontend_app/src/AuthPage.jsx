import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { loginUser, registerUser } from "./services/api";
import "./AuthPage.css";

function AnimatedText({ text, className = "", delay = 0 }) {
  const letters = Array.from(text);

  return (
    <motion.span
      className={className}
      aria-label={text}
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.035,
            delayChildren: delay,
          },
        },
      }}
    >
      {letters.map((letter, index) => (
        <motion.span
          key={`${letter}-${index}`}
          aria-hidden="true"
          style={{ display: "inline-block", whiteSpace: "pre" }}
          variants={{
            hidden: { opacity: 0, y: 18, filter: "blur(4px)" },
            visible: {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
            },
          }}
        >
          {letter === " " ? "\u00A0" : letter}
        </motion.span>
      ))}
    </motion.span>
  );
}

export default function AuthPage({ mode = "login" }) {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(mode === "login");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("fullName") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    if (!email || !password || (!isLogin && !fullName)) {
      setIsError(true);
      setMessage("Please fill in all required fields.");
      return;
    }

    if (!isLogin) {
      const confirmPassword = String(formData.get("confirmPassword") || "");
      if (password !== confirmPassword) {
        setIsError(true);
        setMessage("Passwords do not match.");
        return;
      }
      if (password.length < 8) {
        setIsError(true);
        setMessage("Password must be at least 8 characters.");
        return;
      }
    }

    try {
      setSubmitting(true);
      if (isLogin) {
        await loginUser({ email, password });
      } else {
        await registerUser({
          full_name: fullName,
          email,
          password,
        });
      }
      navigate("/workspace", { replace: true });
    } catch (error) {
      setIsError(true);
      setMessage(
        error.message ||
          "Authentication failed. Please check your credentials and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    const nextMode = !isLogin;
    setIsLogin(nextMode);
    setMessage("");
    setIsError(false);
    navigate(nextMode ? "/login" : "/signup", { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-background-shape auth-shape-one" />
      <div className="auth-background-shape auth-shape-two" />
      <div className="auth-background-shape auth-shape-three" />

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <Link to="/" className="auth-logo">
          <span className="auth-logo-mark">A</span>
          <AnimatedText text="AppScale" delay={0.15} />
        </Link>
      </motion.div>

      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="auth-heading">
          <motion.span
            className="auth-eyebrow"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
          >
            APPSCALE ACCOUNT
          </motion.span>

          <h1>
            <AnimatedText
              text={isLogin ? "Welcome back" : "Create your account"}
              delay={0.2}
            />
          </h1>

          <motion.p
            key={isLogin ? "login-description" : "signup-description"}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
          >
            {isLogin
              ? "Sign in to continue to your AppScale workspace."
              : "Create your account and start analyzing applications."}
          </motion.p>
        </div>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="auth-field">
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Enter your full name"
                autoComplete="name"
                minLength={2}
                required
                disabled={submitting}
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              autoComplete="email"
              required
              disabled={submitting}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              minLength={isLogin ? 1 : 8}
              maxLength={72}
              required
              disabled={submitting}
            />
          </div>

          {!isLogin && (
            <div className="auth-field">
              <label htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Confirm your password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
                disabled={submitting}
              />
            </div>
          )}

          {isLogin && (
            <div className="auth-options">
              <label className="remember-option">
                <input type="checkbox" name="rememberMe" />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="auth-text-button"
                onClick={() => {
                  setIsError(false);
                  setMessage(
                    "Password reset requires email service configuration on the server."
                  );
                }}
              >
                Forgot password?
              </button>
            </div>
          )}

          <motion.button
            type="submit"
            className="auth-submit"
            disabled={submitting}
            whileHover={submitting ? {} : { y: -2, scale: 1.01 }}
            whileTap={submitting ? {} : { scale: 0.98 }}
          >
            <span>
              {submitting
                ? isLogin
                  ? "Signing in..."
                  : "Creating account..."
                : isLogin
                  ? "Login to AppScale"
                  : "Create Account"}
            </span>
            {!submitting && <span className="auth-submit-arrow">↗</span>}
          </motion.button>

          {message && (
            <p
              className="auth-message"
              role={isError ? "alert" : "status"}
              style={isError ? { color: "#b91c1c" } : undefined}
            >
              {message}
            </p>
          )}
        </form>

        <div className="auth-switch">
          <span>
            {isLogin
              ? "Don't have an account?"
              : "Already have an account?"}
          </span>

          <button type="button" onClick={switchMode} disabled={submitting}>
            {isLogin ? "Sign up" : "Login"}
          </button>
        </div>
      </motion.div>

      <motion.p
        className="auth-footer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.6 }}
      >
        © {new Date().getFullYear()} AppScale. All rights reserved.
      </motion.p>
    </div>
  );
}
