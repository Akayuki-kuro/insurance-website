// script.js - Asuransiakhir (single-file logic)
// Handles: auth (signup/login), product purchase forms, premi calc, checkout, history

document.addEventListener("DOMContentLoaded", () => {
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  // storage keys
  const KEY_USERS = "asuransiakhir_users_v1";
  const KEY_SESSION = "asuransiakhir_session_v1";
  const KEY_HISTORY = "asuransiakhir_history_v1";
  const KEY_CHECKOUT = "asuransiakhir_checkout_v1";

  // simple storage helpers
  function readUsers(){ return JSON.parse(localStorage.getItem(KEY_USERS) || "[]"); }
  function saveUsers(u){ localStorage.setItem(KEY_USERS, JSON.stringify(u)); }
  function getSession(){ return JSON.parse(localStorage.getItem(KEY_SESSION) || "null"); }
  function setSession(s){ localStorage.setItem(KEY_SESSION, JSON.stringify(s)); }
  function clearSession(){ localStorage.removeItem(KEY_SESSION); }
  function readHistory(){ return JSON.parse(localStorage.getItem(KEY_HISTORY) || "[]"); }
  function saveHistory(h){ localStorage.setItem(KEY_HISTORY, JSON.stringify(h)); }
  function setCheckout(obj){ localStorage.setItem(KEY_CHECKOUT, JSON.stringify(obj)); }
  function getCheckout(){ return JSON.parse(localStorage.getItem(KEY_CHECKOUT) || "null"); }
  function clearCheckout(){ localStorage.removeItem(KEY_CHECKOUT); }

  function isEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function formatRp(n){
    if(typeof n !== "number") n = Number(n) || 0;
    return n.toLocaleString('id-ID');
  }

  /* -------------------------
        AUTH: SIGNUP
  ------------------------- */
  $("#signupForm")?.addEventListener("submit", e=>{
    e.preventDefault();
    const email = $("#suEmail").value.trim();
    const pass = $("#suPass").value;
    const pass2 = $("#suPass2").value;
    const name = $("#suNama").value.trim();
    const hp = $("#suHp").value.trim();
    const msg = $("#signupMsg");
    if(msg){ msg.textContent=""; msg.style.color=""; }

    if(!email||!pass||!pass2||!name||!hp){ if(msg) msg.textContent="Semua field wajib diisi."; return; }
    if(!isEmail(email)){ if(msg) msg.textContent="Format email tidak valid."; return; }
    if(pass.length < 8){ if(msg) msg.textContent="Password minimal 8 karakter."; return; }
    if(pass !== pass2){ if(msg) msg.textContent="Password & konfirmasi tidak sama."; return; }
    if(name.length < 3 || name.length > 32 || /\d/.test(name)){ if(msg) msg.textContent="Nama harus 3–32 karakter dan tidak mengandung angka."; return; }
    if(!/^08[0-9]{8,14}$/.test(hp)){ if(msg) msg.textContent="No HP harus mulai 08 dan 10–16 digit."; return; }

    const users = readUsers();
    if(users.some(u => u.email.toLowerCase() === email.toLowerCase())){ if(msg) msg.textContent="Email sudah terdaftar."; return; }

    users.push({email, password: pass, name, hp});
    saveUsers(users);
    if(msg){ msg.style.color="#0a8a00"; msg.textContent="Pendaftaran berhasil. Arahkan ke login..."; }
    setTimeout(()=> window.location = "login.html", 900);
  });

  /* -------------------------
    AUTH: LOGIN
  ------------------------- */
  $("#loginForm")?.addEventListener("submit", e=>{
    e.preventDefault();
    const email = $("#liEmail").value.trim();
    const pass = $("#liPass").value;
    const msg = $("#loginMsg");
    if(msg){ msg.textContent=""; msg.style.color=""; }

    if(!email || !pass){ if(msg) msg.textContent="Email & password wajib diisi."; return; }
    if(!isEmail(email)){ if(msg) msg.textContent="Format email tidak valid."; return; }

    const users = readUsers();
    const u = users.find(x => x.email.toLowerCase() === email.toLowerCase() && x.password === pass);
    if(!u){ if(msg) msg.textContent="Email atau password salah."; return; }

    setSession({email: u.email, name: u.name});
    if(msg){ msg.style.color="#0a8a00"; msg.textContent="Login berhasil. Mengarahkan..."; }
    setTimeout(()=> window.location = "index.html", 700);
  });

  /* -------------------------
  HEADER: show login name / logout
  ------------------------- */
  function refreshHeaderButtons(){
    const sess = getSession();
    const btnLogin = $("#btnLoginHeader");
    const btnSignup = $("#btnSignupHeader");
    if(!btnLogin || !btnSignup) return;
    if(sess){
      btnLogin.textContent = sess.name || sess.email.split("@")[0];
      btnLogin.classList.remove("btn-outline"); btnLogin.classList.add("btn-primary");
      btnLogin.onclick = () => {
        if(confirm("Keluar dari akun?")){ clearSession(); refreshHeaderButtons(); window.location="index.html"; }
      };
      btnSignup.textContent = "Histori";
      btnSignup.onclick = () => window.location = "history.html";
    } else {
      btnLogin.textContent = "Login"; btnLogin.classList.remove("btn-primary"); btnLogin.classList.add("btn-outline");
      btnLogin.onclick = () => window.location = "login.html";
      btnSignup.textContent = "Sign Up";
      btnSignup.onclick = () => window.location = "signup.html";
    }
  }
  refreshHeaderButtons();

  /* -------------------------
  PRODUCT: Mobil (form on detail-mobil.html)
  ------------------------- */
  $("#formMobil")?.addEventListener("submit", e=>{
    e.preventDefault();
    const merk = $("#merk")?.value?.trim() || "";
    const jenis = $("#jenis")?.value?.trim() || "";
    const tahun = parseInt($("#tahun")?.value,10);
    const harga = Number($("#harga")?.value);
    const plat = $("#plat")?.value?.trim() || "";
    const mesin = $("#mesin")?.value?.trim() || "";
    const rangka = $("#rangka")?.value?.trim() || "";
    const pemilik = $("#pemilik")?.value?.trim() || "";
    const files = $("#foto")?.files || [];
    const pMsg = $("#premiMobil");
    if(pMsg){ pMsg.textContent=""; pMsg.style.color=""; }

    if(!merk||!jenis||!tahun||!harga||!plat||!mesin||!rangka||!pemilik){
      if(pMsg) pMsg.textContent="Semua field wajib diisi."; return;
    }
    if(files.length < 6){
      if(!confirm("Idealnya Anda mengunggah 6 foto (depan, belakang, kiri, kanan, dashboard, mesin). Teruskan dengan "+files.length+" file?")) return;
    }

    const currentYear = new Date().getFullYear();
    const umur = currentYear - tahun;
    let premi = 0;
    if(umur >= 0 && umur <= 3) premi = 0.025 * harga;
    else if(umur > 3 && umur <= 5){
      if(harga < 200000000) premi = 0.04 * harga;
      else premi = 0.03 * harga;
    } else if(umur > 5) premi = 0.05 * harga;
    else premi = 0.05 * harga;

    premi = Math.round(premi);

    const checkout = {
      product: "Asuransi Mobil",
      type: "mobil",
      details: { merk, jenis, tahun, harga, plat, mesin, rangka, pemilik, photosCount: files.length },
      premi_per_year: premi,
      currency: "IDR",
      createdAt: new Date().toISOString()
    };
    setCheckout(checkout);
    if(pMsg){ pMsg.style.color="#0a8a00"; pMsg.textContent = `Estimasi premi: Rp ${formatRp(premi)} /tahun — menuju Checkout...`; }
    setTimeout(()=> window.location = "checkout.html", 900);
  });

  /* -------------------------
  PRODUCT: Kesehatan
  ------------------------- */
  $("#formKesehatan")?.addEventListener("submit", e=>{
    e.preventDefault();
    const nama = $("#ksNama")?.value?.trim() || "";
    const lahirVal = $("#ksLahir")?.value || "";
    const job = $("#ksJob")?.value?.trim() || "";
    const rokok = Number($("#ksRokok")?.value || 0);
    const hipert = Number($("#ksHipertensi")?.value || 0);
    const diabetes = Number($("#ksDiabetes")?.value || 0);
    const pMsg = $("#premiKesehatan");
    if(pMsg){ pMsg.textContent=""; pMsg.style.color=""; }

    if(!nama || !lahirVal || !job){
      if(pMsg) pMsg.textContent="Semua field wajib diisi."; return;
    }
    const lahir = new Date(lahirVal);
    if(Number.isNaN(lahir.getTime())){ if(pMsg) pMsg.textContent="Tanggal lahir tidak valid."; return; }
    const umur = new Date().getFullYear() - lahir.getFullYear();

    const P = 2000000; // dasar per tahun
    let m = 0;
    if(umur <= 20) m = 0.1;
    else if(umur <= 35) m = 0.2;
    else if(umur <= 50) m = 0.25;
    else m = 0.4;

    const premi = Math.round(P + (m * P) + (rokok * 0.5 * P) + (hipert * 0.4 * P) + (diabetes * 0.5 * P));

    const checkout = {
      product: "Asuransi Kesehatan",
      type: "kesehatan",
      details: { nama, lahir: lahirVal, umur, job, rokok, hipert, diabetes },
      premi_per_year: premi,
      currency: "IDR",
      createdAt: new Date().toISOString()
    };
    setCheckout(checkout);
    if(pMsg){ pMsg.style.color="#0a8a00"; pMsg.textContent = `Estimasi premi: Rp ${formatRp(premi)} /tahun — menuju Checkout...`; }
    setTimeout(()=> window.location = "checkout.html", 900);
  });

  /* -------------------------
  PRODUCT: Jiwa
  ------------------------- */
  $("#formJiwa")?.addEventListener("submit", e=>{
    e.preventDefault();
    const nama = $("#jwNama")?.value?.trim() || "";
    const lahirVal = $("#jwLahir")?.value || "";
    const tanggungan = Number($("#jwTanggungan")?.value || 0);
    const pMsg = $("#premiJiwa");
    if(pMsg){ pMsg.textContent=""; pMsg.style.color=""; }

    if(!nama || !lahirVal || !tanggungan){ if(pMsg) pMsg.textContent="Semua field wajib diisi."; return; }
    const lahir = new Date(lahirVal);
    if(Number.isNaN(lahir.getTime())){ if(pMsg) pMsg.textContent="Tanggal lahir tidak valid."; return; }
    const umur = new Date().getFullYear() - lahir.getFullYear();

    let m = 0;
    if(umur <= 30) m = 0.002;   // 0.2%
    else if(umur <= 50) m = 0.004; // 0.4%
    else m = 0.01; // 1%

    const premiPerMonth = Math.round(m * tanggungan);

    const checkout = {
      product: "Asuransi Jiwa",
      type: "jiwa",
      details: { nama, lahir: lahirVal, umur, tanggungan },
      premi_per_month: premiPerMonth,
      currency: "IDR",
      createdAt: new Date().toISOString()
    };
    setCheckout(checkout);
    if(pMsg){ pMsg.style.color="#0a8a00"; pMsg.textContent = `Estimasi premi: Rp ${formatRp(premiPerMonth)} /bulan — menuju Checkout...`; }
    setTimeout(()=> window.location = "checkout.html", 900);
  });

  /* -------------------------
  CHECKOUT: checkout.html
  ------------------------- */
  if(window.location.pathname.endsWith("checkout.html") || window.location.pathname.endsWith("/checkout.html")){
    const co = getCheckout();
    const container = $("#checkoutDetail");
    if(!co){
      if(container) container.innerHTML = "<p>Tidak ada item checkout. Kembali ke <a href='index.html'>Home</a></p>";
    } else {
      let html = `<div class="form-card"><h3>${co.product}</h3>`;
      if(co.type === "mobil"){
        html += `<p><strong>Merk:</strong> ${co.details.merk} &nbsp; <strong>Tahun:</strong> ${co.details.tahun}</p>`;
        html += `<p><strong>Estimasi premi:</strong> Rp ${formatRp(co.premi_per_year)} /tahun</p>`;
      } else if(co.type === "kesehatan"){
        html += `<p><strong>Nama:</strong> ${co.details.nama} &nbsp; <strong>Umur:</strong> ${co.details.umur}</p>`;
        html += `<p><strong>Estimasi premi:</strong> Rp ${formatRp(co.premi_per_year)} /tahun</p>`;
      } else if(co.type === "jiwa"){
        html += `<p><strong>Nama:</strong> ${co.details.nama} &nbsp; <strong>Umur:</strong> ${co.details.umur}</p>`;
        html += `<p><strong>Estimasi premi:</strong> Rp ${formatRp(co.premi_per_month)} /bulan</p>`;
      }
      html += `<label>Pilih Metode Pembayaran</label>
        <select id="payMethod">
          <option value="bank">Transfer Bank</option>
          <option value="ewallet">E-Wallet</option>
          <option value="card">Kartu Kredit</option>
        </select>
        <div style="margin-top:20px">
          <button id="payBtn" class="btn btn-primary full">Bayar Sekarang</button>
          <a href="detail-jiwa.html" class="btn btn-collerbayar full" style="margin-top:10px;display:inline-block">Batal</a>
        </div></div>`;
      if(container) container.innerHTML = html;

      $("#payBtn")?.addEventListener("click", ()=>{
        const sess = getSession();
        if(!sess){ alert("Silakan login dulu untuk melanjutkan pembayaran."); window.location = "login.html"; return; }

        const hist = readHistory();
        const id = Date.now();
        const item = {
          id,
          product: co.product,
          type: co.type,
          details: co.details,
          premi_per_year: co.premi_per_year || null,
          premi_per_month: co.premi_per_month || null,
          method: $("#payMethod")?.value || "bank",
          buyer: sess.email,
          date: new Date().toISOString(),
          status: "Lunas"
        };
        hist.unshift(item);
        saveHistory(hist);
        clearCheckout();
        alert("Pembayaran berhasil. Mengarahkan ke Histori.");
        window.location = "history.html";
      });
    }
  }

  /* -------------------------
  HISTORY: render history page
  ------------------------- */
  if(window.location.pathname.endsWith("history.html") || window.location.pathname.endsWith("/history.html")){
    const list = readHistory();
    const el = $("#historyList");
    if(!el) return;
    if(list.length === 0){
      el.innerHTML = `<p>Belum ada pembelian.</p>`;
    } else {
      el.innerHTML = list.map(h=>{
        const date = new Date(h.date).toLocaleString();
        let priceText = "";
        if(h.premi_per_year) priceText = `Rp ${formatRp(h.premi_per_year)} /tahun`;
        else if(h.premi_per_month) priceText = `Rp ${formatRp(h.premi_per_month)} /bulan`;
        return `<div class="history-item">
          <div>
            <div style="font-weight:700">${h.product}</div>
            <div class="meta">${h.type} • ${date}</div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:700">${priceText}</div>
            <div class="meta">Status: <strong>${h.status}</strong></div>
          </div>
        </div>`;
      }).join("");
    }
  }
});

// Tombol Logout
const btnLogout = document.getElementById("btnLogout");
if (btnLogout) {
  btnLogout.addEventListener("click", () => {
    // Jika ada backend/session
    // localStorage.removeItem("user");
    // sessionStorage.clear();

    // Untuk frontend sederhana → redirect ke login
    window.location.href = "login.html";
  });
}
