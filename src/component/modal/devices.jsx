import { useEffect, useState } from "react";

export default function Devices() {
  const [devices, setDevices] = useState([]);

  useEffect(() => {
    // fake data OR fetch from API
    const stored = JSON.parse(localStorage.getItem("devices")) || [
      { id: 1, name: "Chrome - Windows", active: true },
      { id: 2, name: "Mobile - Android", active: false },
    ];

    setDevices(stored);
  }, []);

  const removeDevice = (id) => {
    const updated = devices.filter((d) => d.id !== id);
    setDevices(updated);
    localStorage.setItem("devices", JSON.stringify(updated));
  };

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">Connected Devices</h1>

      {devices.map((device) => (
        <div key={device.id} className="p-4 border rounded mb-2 flex justify-between">
          <span>{device.name}</span>
          <button
            onClick={() => removeDevice(device.id)}
            className="text-red-500"
          >
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}