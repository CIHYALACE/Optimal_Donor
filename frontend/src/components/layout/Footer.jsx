import { Link } from "react-router-dom";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer id="contact-section" className="text-center text-lg-start text-white bg-dark">
      <section
        className="d-flex flex-wrap justify-content-between align-items-center p-4 gap-2"
        style={{ backgroundColor: "#198754" }}
      >
        <div className="me-5">
          <span>Get connected with us on Social Media:</span>
        </div>

        <div>
          <a
            href="https://www.facebook.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
            className="text-white me-4"
          >
            <i className="fab fa-facebook-f" aria-hidden="true"></i>
          </a>
          <a
            href="https://x.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="X (Twitter)"
            className="text-white me-4"
          >
            <i className="fa-brands fa-x-twitter" aria-hidden="true"></i>
          </a>
          <a
            href="mailto:support@optimaldonor.com"
            aria-label="Email Optimal Donor"
            className="text-white me-4"
          >
            <i className="fas fa-envelope" aria-hidden="true"></i>
          </a>
          <a
            href="https://www.instagram.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="text-white me-4"
          >
            <i className="fab fa-instagram" aria-hidden="true"></i>
          </a>
          <a
            href="https://www.linkedin.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="text-white me-4"
          >
            <i className="fab fa-linkedin" aria-hidden="true"></i>
          </a>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="text-white me-4"
          >
            <i className="fab fa-github" aria-hidden="true"></i>
          </a>
        </div>
      </section>

      <section>
        <div className="container text-center text-md-start mt-5">
          <div className="row mt-3">
            <div className="col-md-3 col-lg-4 col-xl-3 mx-auto mb-4">
              <h6 className="text-uppercase fw-bold">Optimal Donor</h6>
              <hr
                className="mb-4 mt-0 d-inline-block mx-auto"
                style={{
                  width: "60px",
                  backgroundColor: "#198754",
                  height: "2px",
                }}
              />
              <p>
                We believe that everyone has the power to make a difference. Join us in promoting
                social change and supporting causes that matter to you.
              </p>
            </div>

            <div className="col-md-3 col-lg-4 col-xl-3 mx-auto mb-4">
              <h6 className="text-uppercase fw-bold">Useful links</h6>
              <hr
                className="mb-4 mt-0 d-inline-block mx-auto"
                style={{
                  width: "60px",
                  backgroundColor: "#198754",
                  height: "2px",
                }}
              />
              <p>
                <Link to="/about" className="text-white text-decoration-none">
                  About Us
                </Link>
              </p>
              <p>
                <Link to="/campaigns" className="text-white text-decoration-none">
                  Browse Campaigns
                </Link>
              </p>
              <p>
                <Link to="/campaigns/create" className="text-white text-decoration-none">
                  Start a Campaign
                </Link>
              </p>
            </div>

            <div className="col-md-4 col-lg-4 col-xl-3 mx-auto mb-md-0 mb-4">
              <h6 className="text-uppercase fw-bold">Contact</h6>
              <hr
                className="mb-4 mt-0 d-inline-block mx-auto"
                style={{
                  width: "60px",
                  backgroundColor: "#198754",
                  height: "2px",
                }}
              />
              <p>
                <i className="fas fa-home me-3" aria-hidden="true"></i> New Cairo, 10012, Egypt
              </p>
              <p>
                <i className="fas fa-envelope me-3" aria-hidden="true"></i> support@optimaldonor.com
              </p>
              <p>
                <i className="fas fa-phone me-3" aria-hidden="true"></i> +20 10 2798 3379
              </p>
            </div>
          </div>
        </div>
      </section>

      <div
        className="text-center p-3"
        style={{ backgroundColor: "rgba(0, 0, 0, 0.2)" }}
      >
        © {year} Copyright: Optimal Donor
      </div>
    </footer>
  );
}
