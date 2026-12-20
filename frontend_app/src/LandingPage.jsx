
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity, BarChart3, Cloud, ShieldCheck, ArrowRight,
  TrendingUp, Code2, Layers, Gauge, Server,
  CheckCircle2, Sparkles
} from "lucide-react";
import "./LandingPage.css";

const features = [
  { icon: Code2, title: "Application Intelligence", text: "Analyze application structure, modules, APIs and functionality." },
  { icon: TrendingUp, title: "Growth Prediction", text: "Explore future user growth and traffic scenarios." },
  { icon: Gauge, title: "Performance Analysis", text: "Understand application performance and identify bottlenecks." },
  { icon: Cloud, title: "Infrastructure Planning", text: "Estimate server capacity and infrastructure requirements." },
  { icon: Layers, title: "Feature Comparison", text: "Compare your application with similar public applications." },
  { icon: ShieldCheck, title: "Failure Simulation", text: "Explore resilience through controlled failure scenarios." }
];

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: "easeOut" } }
};

function LandingPage() {
  const navigate = useNavigate();
  const openWorkspace = () => {
    navigate("/login");
  };

  return (
    <main className="lp">

      {/* NAVIGATION */}
      <motion.header
        className="lp-nav"
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <a href="#home" className="lp-brand">
          <span className="lp-brand-mark">A</span>
          <span>AppScale</span>
        </a>

        <nav className="lp-nav-links">
          <a href="#home">Home</a>
          <a href="#features">Platform</a>
          <a href="#workflow">How it works</a>
          <a href="#about">About</a>
        </nav>

        <button className="lp-nav-cta" onClick={openWorkspace}>
          Open Platform <ArrowRight size={16} />
        </button>
      </motion.header>

      {/* HERO */}
      <section className="lp-hero" id="home">
        <div className="lp-hero-grid">
          <motion.div
            className="lp-hero-copy"
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.13 } } }}
          >
            <motion.div className="lp-eyebrow" variants={fadeUp}>
              <Sparkles size={15} />
              APPLICATION INTELLIGENCE PLATFORM
            </motion.div>

            <motion.h1 variants={fadeUp}>
              Build smarter.
              <br />
              <span>Scale with confidence.</span>
            </motion.h1>

            <motion.p variants={fadeUp}>
              Understand your application's potential. Analyze its
              capabilities, simulate performance, predict growth and
              make informed infrastructure decisions with AppScale.
            </motion.p>

            <motion.div className="lp-hero-actions" variants={fadeUp}>
              <button className="lp-primary-btn" onClick={openWorkspace}>
                Explore AppScale <ArrowRight size={18} />
              </button>
              <a className="lp-secondary-btn" href="#features">
                Discover the platform
              </a>
            </motion.div>

            <motion.div className="lp-trust-note" variants={fadeUp}>
              <CheckCircle2 size={16} />
              Analyze · Predict · Simulate · Improve
            </motion.div>
          </motion.div>

          {/* PRODUCT PREVIEW */}
          <motion.div
            className="lp-preview-wrap"
            initial={{ opacity: 0, x: 45, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2 }}
          >
            <motion.div
              className="lp-preview"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            >
              <div className="lp-preview-top">
                <div className="lp-window-dots"><i/><i/><i/></div>
                <span>APPSCALE / OVERVIEW</span>
                <Activity size={17}/>
              </div>

              <div className="lp-preview-body">
                <div className="lp-preview-heading">
                  <div>
                    <small>APPLICATION OVERVIEW</small>
                    <h3>Performance insights</h3>
                  </div>
                  <span className="lp-status">Demo preview</span>
                </div>

                <div className="lp-mini-stats">
                  <div><small>Applications</small><strong>08</strong><span>Managed</span></div>
                  <div><small>Analysis</small><strong>24</strong><span>Reports</span></div>
                  <div><small>Scenarios</small><strong>12</strong><span>Simulations</span></div>
                </div>

                <div className="lp-chart-panel">
                  <div className="lp-chart-heading">
                    <div><strong>Performance overview</strong><small>Illustrative analytics</small></div>
                    <BarChart3 size={19}/>
                  </div>
                  <div className="lp-chart">
                    {[36, 48, 42, 66, 54, 76, 61, 88, 72, 96, 82, 100].map((v, i) => (
                      <motion.div
                        key={i}
                        initial={{ height: 0 }}
                        animate={{ height: `${v}%` }}
                        transition={{ duration: 0.8, delay: 0.5 + i * 0.07 }}
                      />
                    ))}
                  </div>
                  <div className="lp-chart-labels"><span>Week 01</span><span>Week 02</span><span>Week 03</span><span>Week 04</span></div>
                </div>

                <div className="lp-preview-bottom">
                  <span><Activity size={15}/> Application insights</span>
                  <span><Cloud size={15}/> Infrastructure planning</span>
                </div>
              </div>
            </motion.div>

            <motion.div className="lp-float-card lp-float-one"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity }}>
              <span className="lp-float-icon"><TrendingUp size={19}/></span>
              <span><strong>Growth insights</strong><small>Scenario analysis</small></span>
            </motion.div>

            <motion.div className="lp-float-card lp-float-two"
              animate={{ y: [0, 9, 0] }}
              transition={{ duration: 4.5, repeat: Infinity }}>
              <span className="lp-float-icon"><Server size={19}/></span>
              <span><strong>Capacity planning</strong><small>Infrastructure view</small></span>
            </motion.div>
          </motion.div>
        </div>

        <div className="lp-hero-bottom">
          <span>ONE PLATFORM</span>
          <div/>
          <span>APPLICATION ANALYSIS</span>
          <div/>
          <span>GROWTH SIMULATION</span>
          <div/>
          <span>PERFORMANCE INSIGHTS</span>
        </div>
      </section>

      {/* INTRODUCTION */}
      <motion.section
        className="lp-intro"
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <span className="lp-section-tag">THE APPSCALE APPROACH</span>
        <h2>Turn application data into<br/><span>better decisions.</span></h2>
        <p>
          AppScale brings application inspection, feature discovery,
          growth forecasting and infrastructure simulation together
          in one unified environment.
        </p>
      </motion.section>

      {/* FEATURES */}
      <section className="lp-features" id="features">
        <div className="lp-section-heading">
          <div>
            <span className="lp-section-tag">PLATFORM CAPABILITIES</span>
            <h2>Everything you need to<br/>understand your application.</h2>
          </div>
          <p>Move from application understanding to informed improvement decisions.</p>
        </div>

        <div className="lp-feature-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.article
                className="lp-feature-card"
                key={feature.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: (index % 3) * 0.1 }}
                whileHover={{ y: -7 }}
              >
                <div className="lp-feature-icon"><Icon size={23}/></div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
                <span className="lp-feature-arrow"><ArrowRight size={17}/></span>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* WORKFLOW */}
      <section className="lp-workflow" id="workflow">
        <div className="lp-workflow-heading">
          <span className="lp-section-tag">HOW IT WORKS</span>
          <h2>A clearer path to<br/>application improvement.</h2>
          <p>Follow a structured process from application input to actionable insights.</p>
        </div>

        <div className="lp-steps">
          {[
            ["01", "Connect", "Provide a ZIP file, authorized repository or website URL."],
            ["02", "Analyze", "Inspect application structure, features and available information."],
            ["03", "Simulate", "Explore growth, traffic, performance and infrastructure scenarios."],
            ["04", "Improve", "Review insights and prioritize potential improvements."]
          ].map(([number, title, text], index) => (
            <motion.div
              className="lp-step"
              key={number}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              transition={{ delay: index * 0.12 }}
            >
              <span className="lp-step-number">{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta" id="about">
        <div className="lp-cta-inner">
          <div>
            <span className="lp-section-tag">READY TO EXPLORE?</span>
            <h2>See your application<br/>from a new perspective.</h2>
            <p>Start exploring the AppScale workspace.</p>
          </div>
          <button className="lp-cta-btn" onClick={openWorkspace}>
            Enter AppScale <ArrowRight size={18}/>
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lp-footer">
        <a href="#home" className="lp-brand lp-footer-brand">
          <span className="lp-brand-mark">A</span> AppScale
        </a>
        <p>Predict Growth. Simulate Performance. Improve Applications.</p>
        <span>© 2026 AppScale. All rights reserved.</span>
      </footer>
    </main>
  );
}

export default LandingPage;
