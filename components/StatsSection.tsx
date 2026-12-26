import { Users, Star, Clock, MapPin } from "lucide-react";

const stats = [
  {
    icon: Users,
    value: "500+",
    label: "Active Students",
  },
  {
    icon: Star,
    value: "4.8 / 5",
    label: "Student Rating",
  },
  {
    icon: Clock,
    value: "24×7",
    label: "Open Every Day",
  },
  {
    icon: MapPin,
    value: "Bhawarkua",
    label: "Central Indore",
  },
];

export default function StatsSection() {
  return (
    <section className="stats-section" aria-label="Library highlights">
      <div className="stats-container">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stats-item" key={stat.value}>
              <div className="stats-icon-wrap">
                <Icon className="stats-icon" size={20} strokeWidth={1.75} />
              </div>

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