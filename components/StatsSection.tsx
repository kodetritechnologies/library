import {
  FaUsers,
  FaStar,
  FaClock,
  FaMapMarkerAlt,
} from "react-icons/fa";

const stats = [
  {
    icon: FaUsers,
    value: "500+",
    label: "Happy Students",
  },
  {
    icon: FaStar,
    value: "4.8/5",
    label: "Student Rating",
  },
  {
    icon: FaClock,
    value: "24x7",
    label: "Study Access",
  },
  {
    icon: FaMapMarkerAlt,
    value: "Prime Location",
    label: "in Indore",
  },
];

export default function StatsSection() {
  return (
    <section className="stats-section">
      <div className="stats-container">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stats-item" key={stat.value}>
              <Icon className="stats-icon" />

              <div className="stats-content">
                <h3>{stat.value}</h3>
                <p>{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}