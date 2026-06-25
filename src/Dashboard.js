import axios from "axios";
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts";

function Dashboard() {

  const [data, setData] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);

  const [city, setCity] = useState("All");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(0);

  const [bedrooms, setBedrooms] = useState(1);
  const [priceRoom, setPriceRoom] = useState(800);
  const [prediction, setPrediction] = useState(null);

  // =========================
  // ✅ FETCH DATA (LIVE API)
  // =========================
  useEffect(() => {
    axios.get("https://rental-intelligence-platform.onrender.com/rentals")
      .then(res => {
        const clean = res.data.map(d => ({
          ...d,
          price: Number(d.price),
          bedrooms: Number(d.bedrooms)
        }));

        const minVal = Math.min(...clean.map(d => d.price));
        const maxVal = Math.max(...clean.map(d => d.price));

        setData(clean);
        setFiltered(clean);
        setMinPrice(minVal);
        setMaxPrice(maxVal);
        setLoading(false);
      })
      .catch(err => {
        console.log("Fetch error:", err);
        setLoading(false);
      });
  }, []);

  // =========================
  // ✅ FILTER LOGIC
  // =========================
  useEffect(() => {
    if (!data.length) return;

    let result = [...data];

    if (city !== "All") {
      result = result.filter(d => d.city === city);
    }

    const safeMin = Math.min(minPrice, maxPrice);
    const safeMax = Math.max(minPrice, maxPrice);

    result = result.filter(
      d => d.price >= safeMin && d.price <= safeMax
    );

    setFiltered(result);

  }, [data, city, minPrice, maxPrice]);

  // =========================
  // ✅ KPIs
  // =========================
  const totalAll = data.length;

  const avgAll = totalAll
    ? Math.round(data.reduce((a, b) => a + b.price, 0) / totalAll)
    : 0;

  const avgRoom = totalAll
    ? Math.round(
        data.reduce((a, b) => a + (b.price / b.bedrooms), 0) / totalAll
      )
    : 0;

  // =========================
  // ✅ BEDROOM DISTRIBUTION
  // =========================
  const bedroomData = Object.values(
    filtered.reduce((acc, item) => {
      acc[item.bedrooms] = acc[item.bedrooms] || {
        bedrooms: item.bedrooms,
        count: 0
      };
      acc[item.bedrooms].count++;
      return acc;
    }, {})
  );

  // =========================
  // ✅ PRICE EFFICIENCY
  // =========================
  const efficiencyData = filtered.map(d => ({
    title: d.title,
    efficiency: Math.round(d.price / d.bedrooms)
  }));

  // =========================
  // ✅ ML PREDICTION (LIVE API)
  // =========================
  const handlePrediction = () => {

    if (priceRoom <= 0 || bedrooms <= 0) {
      alert("Enter valid values");
      return;
    }

    axios.get("https://rental-intelligence-platform.onrender.com/predict", {
      params: {
        bedrooms,
        price_per_room: priceRoom
      }
    })
    .then(res => setPrediction(res.data.prediction))
    .catch(err => console.log("ML error:", err));
  };

  if (loading) return <h2>Loading...</h2>;

  return (
    <div style={container}>

      <h1>🏠 Rental Intelligence Dashboard</h1>

      {/* FILTERS */}
      <div style={filterRow}>

        <select value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="All">All Cities</option>
          {[...new Set(data.map(d => d.city))].map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <input
          type="range"
          min={Math.min(...data.map(d => d.price))}
          max={Math.max(...data.map(d => d.price))}
          value={minPrice}
          onChange={(e) => setMinPrice(Number(e.target.value))}
        />

        <input
          type="range"
          min={Math.min(...data.map(d => d.price))}
          max={Math.max(...data.map(d => d.price))}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
        />

        <span>
          ${Math.min(minPrice, maxPrice)} - {Math.max(minPrice, maxPrice)}
        </span>

      </div>

      {/* CONTEXT */}
      <p>Showing {filtered.length} of {data.length} listings</p>

      {/* KPI */}
      <div style={kpiRow}>
        <div style={card}>
          <h2>{totalAll}</h2>
          <p>Total Listings</p>
        </div>

        <div style={card}>
          <h2>${avgAll}</h2>
          <p>Avg Price</p>
        </div>

        <div style={card}>
          <h2>${avgRoom}</h2>
          <p>Price / Room</p>
        </div>
      </div>

      {/* PRICE CHART */}
      {filtered.length > 0 && (
        <>
          <h3>📊 Price Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={filtered}>
              <XAxis dataKey="title" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="price" fill="#00ffcc" />
            </BarChart>
          </ResponsiveContainer>
        </>
      )}

      {/* BEDROOM CHART */}
      {bedroomData.length > 0 && (
        <>
          <h3>🛏 Bedroom Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={bedroomData}>
              <XAxis dataKey="bedrooms" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#ffcc00" />
            </BarChart>
          </ResponsiveContainer>
        </>
      )}

      {/* EFFICIENCY */}
      {efficiencyData.length > 0 && (
        <>
          <h3>💰 Price Efficiency</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={efficiencyData}>
              <XAxis dataKey="title" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="efficiency" fill="#00ccff" />
            </BarChart>
          </ResponsiveContainer>
        </>
      )}

      {/* ML */}
      <h3>🤖 Rent Prediction</h3>

      <div style={filterRow}>
        <input
          type="number"
          min="1"
          value={bedrooms}
          onChange={(e) => setBedrooms(Number(e.target.value))}
        />

        <input
          type="number"
          min="100"
          value={priceRoom}
          onChange={(e) => setPriceRoom(Number(e.target.value))}
        />

        <button onClick={handlePrediction}>
          Predict
        </button>
      </div>

      {prediction !== null && (
        <h3>Estimated Rent: ${prediction.toFixed(0)}</h3>
      )}

    </div>
  );
}

// ✅ STYLES
const container = {
  padding: "40px",
  background: "#0f2027",
  color: "white",
  minHeight: "100vh"
};

const filterRow = {
  display: "flex",
  gap: "15px",
  margin: "20px 0",
  alignItems: "center"
};

const kpiRow = {
  display: "flex",
  gap: "20px",
  marginBottom: "20px"
};

const card = {
  flex: 1,
  background: "#1c1f26",
  padding: "20px",
  borderRadius: "10px",
  textAlign: "center"
};

export default Dashboard;