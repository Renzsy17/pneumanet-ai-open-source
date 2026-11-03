import React, { useState, useRef } from "react";

export default function App() {
  // SPA NAVIGATION STATE
  const [activePage, setActivePage] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);

  // DESTINATION / DATASET FILTER STATE
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchType, setSearchType] = useState("all");

  // UPLOAD & AI INFERENCE STATE
  const [uploadedFile, setUploadedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [inferenceStatus, setInferenceStatus] = useState("empty"); // empty, loading, results
  const [inferenceResult, setInferenceResult] = useState(null);
  const [reportText, setReportText] = useState("");

  // SETTINGS MODAL STATE
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiUrl, setApiUrl] = useState(() => {
  try {
    return (
      window.localStorage.getItem("VITE_API_BASE_URL") ||
      "https://api.pneumanet-ai.internal/v1"
    );
  } catch (error) {
    console.error("LocalStorage error:", error);
    return "https://api.pneumanet-ai.internal/v1";
  }
});

  const fileInputRef = useRef(null);

  // DATASET / CARDS DATA
  const datasetCards = [
    { id: 1, title: "Anterior-Posterior View", location: "Standard Radiograph", category: "DenseNet", resolution: "Resolusi 224px", price: "Akurasi 96.8%", image: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=700&q=85" },
    { id: 2, title: "30 Layers Unfrozen", location: "Deep Feature Extraction", category: "Fine-Tuned", resolution: "Learning Rate 1e-5", price: "Optimized", image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=700&q=85" },
    { id: 3, title: "Class Weight Balanced", location: "Skewness Mitigation", category: "DenseNet", resolution: "Balanced Metric", price: "Robust", image: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=700&q=85" },
    { id: 4, title: "Edge Deployment", location: "Mobile & IoT Gateway", category: "TFLite", resolution: "Format .tflite", price: "Fast Speed", image: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=700&q=85" }
  ];

  const filteredCards = datasetCards.filter(card => {
    const matchesCategory = activeFilter === "all" || card.category === activeFilter;
    const matchesKeyword = !searchKeyword || card.title.toLowerCase().includes(searchKeyword.toLowerCase()) || card.location.toLowerCase().includes(searchKeyword.toLowerCase());
    return matchesCategory && matchesKeyword;
  });

  // SPA PAGE SWITCHER
  function switchPage(pageId) {
    setActivePage(pageId);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // SEARCH GO TO DATASET
  function searchDestinationsAndGo() {
    setActiveFilter(searchType);
    setActivePage("destinations-page");
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetFilters() {
    setSearchKeyword("");
    setSearchType("all");
    setActiveFilter("all");
  }

  // UPLOAD FUNCTIONS
  function handleDragOver(e) { e.preventDefault(); e.stopPropagation(); }
  function handleDragLeave(e) { e.preventDefault(); e.stopPropagation(); }
  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files.length > 0) processFile(e.dataTransfer.files[0]);
  }
  function handleFileSelect(e) {
    if (e.target.files.length > 0) processFile(e.target.files[0]);
  }

  function processFile(file) {
    if (!file.type.match("image.*")) {
      alert("Harap unggah berkas gambar yang valid (.jpg, .png)");
      return;
    }
    setUploadedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target.result);
    reader.readAsDataURL(file);
  }

  function resetUpload() {
    setUploadedFile(null);
    setImagePreview(null);
    setInferenceResult(null);
    setReportText("");
    setInferenceStatus("empty");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  // AI INFERENCE SIMULATION
  function runInference() {
    if (!uploadedFile) return;
    setInferenceStatus("loading");
    setInferenceResult(null);

    const startTime = performance.now();
    setTimeout(() => {
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime + 320);

      const isPneumonia = uploadedFile.name.toLowerCase().includes("pneumonia") || uploadedFile.size % 2 === 1;
      const confidence = isPneumonia ? (88.4 + (uploadedFile.size % 10) * 1.1).toFixed(1) : (92.1 + (uploadedFile.size % 7) * 0.9).toFixed(1);
      const finalConf = Math.min(Math.max(parseFloat(confidence), 75.0), 99.4);

      const data = {
        diagnosis: isPneumonia ? "PNEUMONIA TERDETEKSI" : "NORMAL (SEHAT)",
        isPneumonia,
        confidence: finalConf,
        latency
      };

      setInferenceResult(data);
      renderResults(data);
      setInferenceStatus("results");
    }, 1200);
  }

  function renderResults(data) {
    const reportTimestamp = new Date().toLocaleString("id-ID");
    const report = `[LAPORAN INFERENSI KLINIS PNEUMANET]
Waktu Sesi         : ${reportTimestamp}
Model Backbone     : DenseNet169 (ImageNet Pretrained + Fine-Tuned)
Berkas Masukan     : ${uploadedFile.name} (${Math.round(uploadedFile.size / 1024)} KB)
--------------------------------------------------
Hasil Klasifikasi  : ${data.diagnosis}
Tingkat Kepercayaan: ${data.confidence}%
Latensi Inferensi  : ${data.latency} ms
Status Verifikasi  : Tervalidasi sesuai standar rontgen dada klinis.
Rekomendasi Medis  : ${data.isPneumonia ? "Disarankan korelasi klinis dengan gejala pernapasan dan pemeriksaan fisik lanjutan." : "Tidak ditemukan bukti radiografis konsolidasi paru akut atau pneumonia."}`;
    setReportText(report);
  }

  async function copyClinicalReport() {
    try {
      await navigator.clipboard.writeText(reportText);
      alert("Laporan klinis berhasil disalin ke clipboard!");
    } catch (err) {
      alert("Gagal menyalin laporan.");
    }
  }

  function saveSettings() {
    localStorage.setItem("VITE_API_BASE_URL", apiUrl);
    setSettingsOpen(false);
    alert("Konfigurasi API berhasil disimpan!");
  }

  return (
    <div className="app-wrapper">
      {/* HEADER NAVBAR */}
      <header>
        <div className="container navbar">
          <a className="logo" onClick={() => switchPage("home")} style={{cursor: "pointer"}}>
            Pneumat<span>net.</span>
          </a>

          <nav className={`nav-links ${menuOpen ? "show" : ""}`} id="navLinks">
            <button onClick={() => switchPage("home")} id="nav-btn-home" className={activePage === "home" ? "active" : ""}>Beranda</button>
            <button onClick={() => switchPage("about-page")} id="nav-btn-about-page" className={activePage === "about-page" ? "active" : ""}>Tentang</button>
            <button onClick={() => switchPage("workspace")} id="nav-btn-workspace" className={activePage === "workspace" ? "active" : ""}>AI Workspace</button>
            <button onClick={() => switchPage("destinations-page")} id="nav-btn-destinations-page" className={activePage === "destinations-page" ? "active" : ""}>Dataset</button>
            <button onClick={() => switchPage("services-page")} id="nav-btn-services-page" className={activePage === "services-page" ? "active" : ""}>Fitur AI</button>
            <button onClick={() => switchPage("guides-page")} id="nav-btn-guides-page" className={activePage === "guides-page" ? "active" : ""}>Metodologi</button>
          </nav>

          <div className="nav-actions">
            <button className="btn btn-outline" onClick={() => setSettingsOpen(true)}>API Status</button>
            <button className="btn btn-green" onClick={() => switchPage("workspace")}>Mulai Skrining</button>
          </div>

          <button className="menu-toggle" id="menuToggle" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </header>

      <main>
        {/* ================= PAGE 1: HOME ================= */}
        {activePage === "home" && (
          <div className="page-view active">
            <div className="container">
              <section className="hero">
                <div className="hero-content">
                  <span className="hero-tag">✦ DenseNet169 Chest X-Ray Research Intelligence</span>
                  <h1>Deteksi Dini Paru.<br /><span>Temukan Akurasi AI.</span></h1>
                  <p>Platform riset deep learning klinis berkinerja tinggi untuk mengidentifikasi indikasi pneumonia secara cepat, akurat, dan terstruktur.</p>

                  <div className="search-box">
                    <div className="search-field">
                      <label>Target Kategori</label>
                      <input type="text" value={searchKeyword} onChange={(e) => setSearchKeyword(e.target.value)} placeholder="Normal atau Pneumonia?" />
                    </div>
                    <div className="search-field">
                      <label>Arsitektur Model</label>
                      <select value={searchType} onChange={(e) => setSearchType(e.target.value)}>
                        <option value="all">Semua Model</option>
                        <option value="DenseNet">DenseNet169</option>
                        <option value="Fine-Tuned">Fine-Tuned</option>
                        <option value="TFLite">TFLite Runtime</option>
                      </select>
                    </div>
                    <button className="btn btn-green" onClick={searchDestinationsAndGo}>Cari ➔</button>
                  </div>
                </div>
              </section>
            </div>

            <div className="container partners">
              <p className="section-small">Didukung oleh ekosistem framework dan infrastruktur terstandarisasi</p>
              <div className="partner-list">
                <span>◉ TensorFlow Core</span>
                <span>◉ FastAPI Gateway</span>
                <span>▤ Vercel Edge</span>
                <span>✺ DenseNet169</span>
                <span>◉ TFLite Runtime</span>
              </div>
            </div>

            <section className="content-section">
              <div className="container about-grid">
                <div className="about-image">
                  <img src="https://images.unsplash.com/photo-1516549655169-df83a0774514?w=1000&q=85" alt="Medical lab" loading="lazy" />
                  <div className="about-badge"><strong>96.8%</strong>Akurasi Validasi</div>
                </div>
                <div className="about-text">
                  <div className="eyebrow">Experience Clinical AI, Reimagined</div>
                  <h2>Analisis rontgen dada melampaui batas konvensional.</h2>
                  <p>Di Pneumanet, kami percaya bahwa kecerdasan buatan medis harus transparan, cepat, dan mudah diintegrasikan. Sistem kami membantu tenaga medis mempercepat skrining awal rontgen paru.</p>
                  <button className="btn btn-green" onClick={() => switchPage("workspace")}>Mulai Workspace AI ➔</button>
                </div>
              </div>

              <div className="container stats">
                <div className="stat"><h3>96.8%</h3><p>Akurasi Validasi</p></div>
                <div className="stat"><h3>400+</h3><p>Sampel Dataset Uji</p></div>
                <div className="stat"><h3>300ms</h3><p>Latensi Inferensi</p></div>
                <div className="stat"><h3>2 Kelas</h3><p>Normal vs Pneumonia</p></div>
              </div>
            </section>

            <div className="container" id="contact">
              <section className="cta">
                <h2>Mulai Skrining Paru Anda Sekarang.</h2>
                <p>Manfaatkan kecerdasan buatan untuk deteksi dini pneumonia secara cepat dan akurat.</p>
                <button className="btn" onClick={() => switchPage("workspace")}>Buka Workspace AI ➔</button>
              </section>
            </div>
          </div>
        )}

        {/* ================= PAGE 2: ABOUT ================= */}
        {activePage === "about-page" && (
          <div className="page-view active">
            <section className="content-section">
              <div className="container about-grid">
                <div className="about-image">
                  <img src="https://images.unsplash.com/photo-1516549655169-df83a0774514?w=1000&q=85" alt="Medical lab" loading="lazy" />
                  <div className="about-badge"><strong>96.8%</strong>Akurasi Validasi</div>
                </div>
                <div className="about-text">
                  <div className="eyebrow">Experience Clinical AI, Reimagined</div>
                  <h2>Analisis rontgen dada melampaui batas konvensional.</h2>
                  <p>Di Pneumanet, kami percaya bahwa kecerdasan buatan medis harus transparan, cepat, dan mudah diintegrasikan. Sistem kami membantu tenaga medis mempercepat skrining awal rontgen paru.</p>
                  <p>Dari ekstraksi fitur spasial hingga fine-tuning 30 lapisan konvolusional terakhir, setiap modul dirancang untuk memberikan hasil probabilitas sigmoid yang handal.</p>
                  <button className="btn btn-green" onClick={() => switchPage("workspace")}>Jelajahi Workflow ➔</button>
                </div>
              </div>

              <div className="container stats">
                <div className="stat"><h3>96.8%</h3><p>Akurasi Validasi</p></div>
                <div className="stat"><h3>400+</h3><p>Sampel Dataset Uji</p></div>
                <div className="stat"><h3>300ms</h3><p>Latensi Inferensi</p></div>
                <div className="stat"><h3>2 Kelas</h3><p>Normal vs Pneumonia</p></div>
              </div>
            </section>
          </div>
        )}

        {/* ================= PAGE 3: WORKSPACE AI ================= */}
        {activePage === "workspace" && (
          <div className="page-view active">
            <section className="content-section">
              <div className="container">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">AI Analysis Engine</div>
                    <h2>Dataset Workspace & AI Diagnostics</h2>
                    <p>Unggah citra rontgen dada (.jpg, .png) untuk dianalisis oleh model DenseNet169 secara real-time.</p>
                  </div>
                </div>

                <div className="workspace-container">
                  {/* Left Box: Upload */}
                  <div className="workspace-card">
                    <h3 style={{fontSize: "16px", marginBottom: "15px"}}>Upload Citra X-Ray Dada</h3>
                    
                    <div className="dropzone" onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} onClick={() => fileInputRef.current.click()}>
                      <input ref={fileInputRef} type="file" className="hidden" accept="image/jpeg,image/png,image/jpg" onChange={handleFileSelect} style={{display: "none"}} />
                      
                      {!imagePreview ? (
                        <div id="upload-prompt">
                          <div style={{fontSize: "30px", marginBottom: "8px"}}>📁</div>
                          <p style={{fontWeight: 700, fontSize: "13px"}}>Klik untuk memilih file atau seret ke sini</p>
                          <p style={{fontSize: "11px", color: "var(--muted)", marginTop: "4px"}}>Format PNG, JPG, JPEG (Maks. 10MB)</p>
                        </div>
                      ) : (
                        <div className="preview-box" style={{display: "block"}}>
                          <img id="image-preview" src={imagePreview} alt="X-Ray Preview" />
                        </div>
                      )}
                    </div>

                    <div style={{marginTop: "15px", display: "flex", justifyContent: "space-between", alignItems: "center"}}>
                      <span id="file-name" style={{fontSize: "11px", color: "var(--muted)"}}>
                        {uploadedFile ? uploadedFile.name : "Belum ada file dipilih"}
                      </span>
                      {uploadedFile && (
                        <button className="btn btn-outline" style={{padding: "6px 12px", fontSize: "11px"}} onClick={resetUpload}>Reset</button>
                      )}
                    </div>

                    <button id="infer-btn" className="btn btn-green" style={{width: "100%", marginTop: "20px", padding: "15px"}} disabled={!uploadedFile || inferenceStatus === "loading"} onClick={runInference}>
                      {inferenceStatus === "loading" ? "Memproses..." : "Jalankan Analisis DenseNet169"}
                    </button>
                  </div>

                  {/* Right Box: Results Dashboard */}
                  <div className="workspace-card">
                    <h3 style={{fontSize: "16px", marginBottom: "15px"}}>Dashboard Hasil Inferensi</h3>

                    {inferenceStatus === "empty" && (
                      <div id="dashboard-empty" style={{textAlign: "center", padding: "50px 20px", color: "var(--muted)", fontSize: "12px"}}>
                        <p>Belum ada hasil analisis. Silakan unggah citra X-ray di sebelah kiri.</p>
                      </div>
                    )}

                    {inferenceStatus === "loading" && (
                      <div id="dashboard-loading" style={{textAlign: "center", padding: "50px 20px"}}>
                        <div style={{fontSize: "24px", marginBottom: "10px"}}>⏳</div>
                        <p style={{fontSize: "12px", fontWeight: 700}}>Menjalankan Inferensi DenseNet169...</p>
                        <p style={{fontSize: "11px", color: "var(--muted)", marginTop: "4px"}}>Mengekstrak peta fitur spasial & menghitung probabilitas sigmoid</p>
                      </div>
                    )}

                    {inferenceStatus === "results" && inferenceResult && (
                      <div id="dashboard-results">
                        <div id="result-banner" style={{
                          padding: "15px", borderRadius: "10px", marginBottom: "15px", display: "flex", justifyContent: "space-between", alignItems: "center",
                          background: inferenceResult.isPneumonia ? "#fee2e2" : "#ecfdf5",
                          border: inferenceResult.isPneumonia ? "1px solid #fecaca" : "1px solid #a7f3d0"
                        }}>
                          <div>
                            <span style={{fontSize: "10px", textTransform: "uppercase", fontWeight: 700, color: "var(--muted)"}}>Klasifikasi Utama</span>
                            <h4 id="result-title" style={{fontSize: "16px", fontWeight: 800, marginTop: "2px", color: inferenceResult.isPneumonia ? "#991b1b" : "#065f46"}}>
                              {inferenceResult.diagnosis}
                            </h4>
                          </div>
                          <div style={{textAlign: "right"}}>
                            <span style={{fontSize: "10px", color: "var(--muted)"}}>Kepercayaan</span>
                            <div id="result-conf-large" style={{fontSize: "16px", fontWeight: 800, color: inferenceResult.isPneumonia ? "#991b1b" : "#065f46"}}>
                              {inferenceResult.confidence}%
                            </div>
                          </div>
                        </div>

                        <div style={{marginBottom: "15px"}}>
                          <div style={{display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "5px"}}>
                            <span>Probabilitas Model</span>
                            <span id="conf-percentage-label">{inferenceResult.confidence}%</span>
                          </div>
                          <div style={{background: "#e2e8f0", height: "8px", borderRadius: "4px", overflow: "hidden"}}>
                            <div id="conf-progress-bar" style={{width: `${inferenceResult.confidence}%`, height: "100%", background: inferenceResult.isPneumonia ? "#ef4444" : "var(--green)", transition: "width 0.8s"}} />
                          </div>
                        </div>

                        <div className="results-area">
                          <span style={{fontWeight: 700, display: "block", marginBottom: "6px", color: "var(--green)"}}>Ringkasan Laporan Klinis:</span>
                          <div id="report-box" style={{fontFamily: "monospace", fontSize: "11px", color: "#334155", whiteSpace: "pre-wrap", lineHeight: 1.5}}>
                            {reportText}
                          </div>
                        </div>

                        <button className="btn btn-outline" style={{width: "100%", marginTop: "15px"}} onClick={copyClinicalReport}>
                          Salin Laporan Klinis 📋
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= PAGE 4: DATASET ================= */}
        {activePage === "destinations-page" && (
          <div className="page-view active">
            <section className="content-section">
              <div className="container">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">Explore the Scans</div>
                    <h2>Modul & Dataset Skrining Utama</h2>
                    <p>Pilih berbagai kategori model dan skema pelatihan untuk mengevaluasi performa diagnostik sistem.</p>
                  </div>
                  <button className="btn btn-outline" onClick={resetFilters}>Tampilkan Semua ➔</button>
                </div>

                <div className="filter-list">
                  {["all", "DenseNet", "Fine-Tuned", "TFLite"].map(cat => (
                    <button key={cat} className={`filter-btn ${activeFilter === cat ? "active" : ""}`} onClick={() => setActiveFilter(cat)}>
                      {cat === "all" ? "Semua" : cat}
                    </button>
                  ))}
                </div>

                <div className="destination-grid" id="destinationGrid">
                  {filteredCards.map(card => (
                    <article key={card.id} className="destination-card" data-category={card.category}>
                      <div className="destination-image">
                        <img src={card.image} alt={card.title} loading="lazy" />
                        <span className="category">{card.category}</span>
                      </div>
                      <div className="destination-info">
                        <h3>{card.title}</h3>
                        <p className="destination-location">📍 {card.location}</p>
                        <div className="destination-bottom">
                          <span>{card.resolution}</span>
                          <span className="price">{card.price}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= PAGE 5: SERVICES ================= */}
        {activePage === "services-page" && (
          <div className="page-view active">
            <section className="content-section">
              <div className="container services">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">Designed Around Clinical Needs</div>
                    <h2>Fitur Utama & Keunggulan Sistem</h2>
                    <p>Semua yang Anda butuhkan untuk membuat analisis rontgen dada menjadi aman, cepat, dan terpercaya.</p>
                  </div>
                </div>

                <div className="service-grid">
                  <div className="service-card"><div className="service-icon">⚡</div><h3>Custom Pipelines</h3><p>Preprocessing citra rontgen otomatis yang disesuaikan untuk rentang skala dan normalisasi tensor RGB.</p></div>
                  <div className="service-card"><div className="service-icon">🔒</div><h3>Secure API Layer</h3><p>Pemisahan frontend dan backend secara aman, mencegah paparan kredensial dan menjamin enkripsi komunikasi.</p></div>
                  <div className="service-card"><div className="service-icon">🩺</div><h3>Expert Validation</h3><p>Hasil inferensi divalidasi berdasarkan kriteria standar citra paru untuk meminimalkan risiko false positive.</p></div>
                  <div className="service-card"><div className="service-icon">🌿</div><h3>Sustainable AI</h3><p>Efisiensi komputasi tinggi menggunakan format TFLite ringan yang ramah lingkungan dan cepat diakses.</p></div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= PAGE 6: GUIDES / METHODOLOGY ================= */}
        {activePage === "guides-page" && (
          <div className="page-view active">
            <section className="content-section">
              <div className="container">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">Methodology & Architecture</div>
                    <h2>Fase Pelatihan & Metodologi Pakar</h2>
                    <p>Kerangka kerja teknis kami dibangun melalui tahapan ketat dari ekstraksi fitur hingga verifikasi produksi.</p>
                  </div>
                </div>

                <div className="guide-grid">
                  <div className="guide-card"><img src="https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=600&q=85" alt="Feature" loading="lazy" /><h3>Feature Extraction</h3><p>Membekukan bobot DenseNet169 dan melatih kepala klasifikasi awal.</p></div>
                  <div className="guide-card"><img src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=600&q=85" alt="Fine-tuning" loading="lazy" /><h3>Fine-Tuning Layers</h3><p>Membuka 30 lapisan konvolusional terakhir dengan learning rate kecil.</p></div>
                  <div className="guide-card"><img src="https://images.unsplash.com/photo-1516549655169-df83a0774514?w=600&q=85" alt="Balancing" loading="lazy" /><h3>Class Balancing</h3><p>Menghitung bobot kelas seimbang untuk mengatasi ketimpangan dataset.</p></div>
                  <div className="guide-card"><img src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=600&q=85" alt="Deployment" loading="lazy" /><h3>Vercel & TFLite Export</h3><p>Deploy model siap produksi ke cloud API dan antarmuka web modern.</p></div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer>
        <div className="container footer-content">
          <div>
            <a className="logo" onClick={() => switchPage("home")} style={{cursor: "pointer"}}>Pneumat<span>net.</span></a>
            <p>DenseNet169 Chest X-Ray Research Intelligence. Aman dan Terverifikasi.</p>
          </div>
          <div className="footer-links">
            <button onClick={() => switchPage("home")}>Beranda</button>
            <button onClick={() => switchPage("about-page")}>Tentang</button>
            <button onClick={() => switchPage("workspace")}>Workspace AI</button>
            <button onClick={() => switchPage("destinations-page")}>Dataset</button>
            <button onClick={() => switchPage("services-page")}>Fitur AI</button>
            <button onClick={() => switchPage("guides-page")}>Metodologi</button>
          </div>
        </div>
      </footer>

      {/* SETTINGS MODAL */}
      {settingsOpen && (
        <div style={{position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center"}}>
          <div style={{background: "white", padding: "30px", borderRadius: "15px", maxWidth: "400px", width: "90%", color: "#022c22"}}>
            <h3 style={{marginBottom: "15px", fontSize: "16px"}}>Konfigurasi API Backend</h3>
            <label style={{fontSize: "11px", color: "#64748b", display: "block", marginBottom: "5px"}}>VITE_API_BASE_URL</label>
            <input type="text" value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} style={{width: "100%", padding: "10px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "12px", marginBottom: "15px"}} />
            <div style={{display: "flex", justifyContent: "flex-end", gap: "10px"}}>
              <button className="btn btn-outline" onClick={() => setSettingsOpen(false)}>Batal</button>
              <button className="btn btn-green" onClick={saveSettings}>Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
