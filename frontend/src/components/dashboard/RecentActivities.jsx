const activities = [
  "Laptop assigned to Finance Department",
  "Printer returned from Maintenance",
  "New Dell Laptop added",
  "Projector transferred to ICT",
];

function RecentActivities() {
  return (
    <div className="dashboard-card">
      <h3>Recent Activities</h3>

      <ul>
        {activities.map((activity, index) => (
          <li key={index}>{activity}</li>
        ))}
      </ul>
    </div>
  );
}

export default RecentActivities;