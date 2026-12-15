import { Container, Row, Col } from "react-bootstrap";
import { Link } from "react-router-dom";

const teamMembers = [
  {
    id: "1",
    name: "Ahmed Soliman",
    title: "CEO & Founder",
    image: "/Soliman.jpg",
    bio: "Ahmed founded Optimal Donor with a vision to make transparent, community-driven fundraising accessible to everyone.",
  },
  {
    id: "2",
    name: "AbdelRahman Youssef",
    title: "Chief Operations Officer",
    image: "/Youssef.jpg",
    bio: "AbdelRahman leads operations, ensuring campaigns run smoothly and funds reach their intended recipients safely and quickly.",
  },
  {
    id: "3",
    name: "Hosam Semry",
    title: "Chief Technology Officer",
    image: "/Semry.jpg",
    bio: "Hosam oversees our technical architecture and engineering, focusing on building a secure, reliable, and user-friendly platform.",
  },
  {
    id: "4",
    name: "Mohamed Loay",
    title: "Community Outreach Director",
    image: "/Loay.jpg",
    bio: "Mohamed builds partnerships with local communities and organizations to raise awareness for impactful campaigns.",
  },
  {
    id: "5",
    name: "Amr Hosam",
    title: "Partnerships & Growth Lead",
    image: "/Amr.jpeg",
    bio: "Amr expands donor engagement and supports campaign organizers with tools and guidance to reach their goals.",
  },
  {
    id: "6",
    name: "Mona Ali",
    title: "Supervisor",
    image: "/Mona.jpeg",
    bio: "A supportive and inspiring leader, always guiding with wisdom, patience, and professionalism. A true mentor who brings out the best in everyone.",
  },
];

const values = [
  {
    icon: "fa-solid fa-people-group",
    title: "Community",
    desc: "We believe in the collective strength of people coming together in moments that matter.",
  },
  {
    icon: "fa-solid fa-shield-halved",
    title: "Trust",
    desc: "Transparent tracking, verified updates, and secure handling on every single fundraiser.",
  },
  {
    icon: "fa-solid fa-heart",
    title: "Compassion",
    desc: "Every campaign represents a real story—we treat each cause with empathy and care.",
  },
  {
    icon: "fa-solid fa-bolt",
    title: "Innovation",
    desc: "Modern tools that make launching, sharing, and supporting fundraisers effortless.",
  },
];

const AboutPage = () => {
  return (
    <div>
      {/* Header */}
      <section className="od-page-header py-5">
        <Container>
          <Row className="align-items-center g-5">
            <Col lg={6}>
              <span className="od-section-kicker d-block mb-2">Our Mission</span>
              <h1 className="display-5 fw-bold mb-3">
                Empowering everyday generosity, <span className="od-gradient-text">together</span>.
              </h1>
              <p className="lead text-muted mb-4" style={{ lineHeight: 1.7 }}>
                Optimal Donor is a community-powered crowdfunding platform where individuals and
                organizations raise support for medical care, education, emergency relief, and
                social impact.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link to="/campaigns" className="btn btn-success btn-lg px-4">
                  Explore Campaigns
                </Link>
                <Link to="/campaigns/create" className="btn btn-outline-success btn-lg px-4">
                  Start a Fundraiser
                </Link>
              </div>
            </Col>
            <Col lg={6}>
              <div className="od-hero-img-frame">
                <img
                  src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1000"
                  alt="Team collaborating"
                  className="img-fluid w-100 object-fit-cover"
                  style={{ height: "360px" }}
                />
              </div>
            </Col>
          </Row>
        </Container>
      </section>

      <Container className="py-5">
        {/* Values */}
        <section className="mb-5">
          <div className="text-center mb-4">
            <span className="od-section-kicker d-block mb-1">What Guides Us</span>
            <h2 className="h2 fw-bold">Our Core Values</h2>
          </div>
          <Row className="g-4">
            {values.map((val) => (
              <Col md={6} lg={3} key={val.title}>
                <div className="od-card h-100 p-4 text-center hover-lift">
                  <div
                    className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                    style={{
                      width: "56px",
                      height: "56px",
                      background: "var(--brand-50)",
                      color: "var(--brand-600)",
                    }}
                  >
                    <i className={`${val.icon} fs-4`} aria-hidden="true"></i>
                  </div>
                  <h3 className="h5 fw-bold mb-2">{val.title}</h3>
                  <p className="small text-muted mb-0">{val.desc}</p>
                </div>
              </Col>
            ))}
          </Row>
        </section>

        {/* Impact Banner */}
        <section className="od-banner-mesh rounded-4 p-5 text-white text-center mb-5">
          <span className="small text-uppercase fw-bold" style={{ color: "var(--brand-400)", letterSpacing: "0.08em" }}>
            Community Impact
          </span>
          <h2 className="h2 fw-bold text-white mt-1 mb-4">Making a measurable difference</h2>
          <Row className="g-4 justify-content-center">
            <Col md={4}>
              <div className="display-4 fw-bold text-white">$2.5M+</div>
              <p className="text-white-50 mb-0">Raised for meaningful causes</p>
            </Col>
            <Col md={4}>
              <div className="display-4 fw-bold text-white">500+</div>
              <p className="text-white-50 mb-0">Successful campaigns funded</p>
            </Col>
            <Col md={4}>
              <div className="display-4 fw-bold text-white">10,000+</div>
              <p className="text-white-50 mb-0">Generous donors worldwide</p>
            </Col>
          </Row>
        </section>

        {/* Team */}
        <section className="mb-5">
          <div className="text-center mb-4">
            <span className="od-section-kicker d-block mb-1">The People</span>
            <h2 className="h2 fw-bold">Meet Our Team</h2>
          </div>
          <Row className="g-4">
            {teamMembers.map((member) => (
              <Col md={6} lg={4} key={member.id}>
                <div className="od-card h-100 p-4 text-center hover-lift">
                  <img
                    src={member.image}
                    alt={member.name}
                    className="rounded-circle mb-3 mx-auto"
                    style={{
                      width: "108px",
                      height: "108px",
                      objectFit: "cover",
                      border: "4px solid var(--brand-50)",
                    }}
                  />
                  <h3 className="h5 fw-bold mb-1">{member.name}</h3>
                  <div className="small fw-semibold mb-3" style={{ color: "var(--brand-600)" }}>
                    {member.title}
                  </div>
                  <p className="small text-muted mb-0">{member.bio}</p>
                </div>
              </Col>
            ))}
          </Row>
        </section>

        {/* Contact CTA */}
        <section>
          <div className="od-card p-5 text-center">
            <h2 className="h3 fw-bold mb-2">Have questions or want to partner?</h2>
            <p className="text-muted mb-4">
              Our support team is always happy to help campaign organizers and donors.
            </p>
            <div className="d-flex justify-content-center flex-wrap gap-3">
              <a href="mailto:support@optimaldonor.com" className="btn btn-success px-4">
                <i className="fa-solid fa-envelope me-2" aria-hidden="true"></i>
                Email Support
              </a>
              <a href="tel:+201027983379" className="btn btn-outline-success px-4">
                <i className="fa-solid fa-phone me-2" aria-hidden="true"></i>
                Call Us
              </a>
            </div>
          </div>
        </section>
      </Container>
    </div>
  );
};

export default AboutPage;
