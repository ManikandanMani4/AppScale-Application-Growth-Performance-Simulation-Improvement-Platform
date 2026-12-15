
import React, { useState } from "react";
import { motion } from "framer-motion";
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
            staggerChildren: 0.045,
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
            hidden: {
              opacity: 0,
              y: 22,
              filter: "blur(5px)",
            },
            visible: {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              transition: {
                duration: 0.5,
                ease: [0.22, 1, 0.36, 1],
              },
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
  const [isLogin, setIsLogin] = useState(mode === "login");
  const [message, setMessage] = useState("");

  
const handleSubmit = (event) => {
  event.preventDefault();

  const formData = new FormData(event.currentTarget);
  const email = formData.get("email");
  const password = formData.get("password");

  if (!email || !password) {
    setMessage("Please fill in all required fields.");
    return;
  }

  if (!isLogin) {
    const confirmPassword = formData.get("confirmPassword");

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }
  }

  // Dummy authentication: enter the workspace
  sessionStorage.setItem("appscale_demo_logged_in", "true");
  sessionStorage.setItem("appscale_demo_email", email);

  window.location.href = "/workspace";
};

  const switchMode = () => {
    const nextMode = !isLogin;
    setIsLogin(nextMode);
    setMessage("");

    window.history.pushState(
      {},
      "",
      nextMode ? "/login" : "/signup"
    );
  };

  return (
    <div className="auth-page">
      <div className="auth-background-shape auth-shape-one" />
      <div className="auth-background-shape auth-shape-two" />
      <div className="auth-background-shape auth-shape-three" />

      <motion.a
        href="/"
        className="auth-logo"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <span className="auth-logo-mark">A</span>
        <AnimatedText text="AppScale" delay={0.2} />
      </motion.a>

      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 35, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 0.8,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <div className="auth-heading">
          <motion.span
            className="auth-eyebrow"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            APPSCALE ACCOUNT
          </motion.span>

          <h1>
            <AnimatedText
              text={isLogin ? "Welcome back" : "Create your account"}
              delay={0.3}
            />
          </h1>

          <motion.p
            key={isLogin ? "login-description" : "signup-description"}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            {isLogin
              ? "Sign in to continue to your AppScale workspace."
              : "Create your account and start exploring AppScale."}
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
                required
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
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              autoComplete={
                isLogin ? "current-password" : "new-password"
              }
              minLength={8}
              required
            />
          </div>

          {!isLogin && (
            <div className="auth-field">
              <label htmlFor="confirmPassword">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="Confirm your password"
                autoComplete="new-password"
                minLength={8}
                required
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
                onClick={() =>
                  setMessage(
                    "Password recovery will be available after backend integration."
                  )
                }
              >
                Forgot password?
              </button>
            </div>
          )}

          <motion.button
            type="submit"
            className="auth-submit"
            whileHover={{ y: -2, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
          >
            <AnimatedText
              text={isLogin ? "Login to AppScale" : "Create Account"}
            />
            <span className="auth-submit-arrow">↗</span>
          </motion.button>

          {message && (
            <p className="auth-message" role="status">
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

          <button type="button" onClick={switchMode}>
            {isLogin ? "Sign up" : "Login"}
          </button>
        </div>
      </motion.div>

      <motion.p
        className="auth-footer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.7 }}
      >
        © {new Date().getFullYear()} AppScale. All rights reserved.
      </motion.p>
    </div>
  );
}
