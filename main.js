(() => {
    const API_BASE = window.API_BASE || "";

    const $ = id => document.getElementById(id);
    const elAll = sel => document.querySelectorAll(sel);

    document.addEventListener("DOMContentLoaded", () => {
        const pl = document.getElementById("page-loader");
        if (pl) { pl.style.display = "block"; setTimeout(() => pl.style.display = "none", 550); }

        bindAuthForms();
        bindTopbarLogo();
        bindDashboard();
    });

    function bindTopbarLogo() {
    }

    window.goHome = () => { window.location.href = "index.html"; };

    function bindAuthForms() {
        const loginForm = $("loginForm");
        const registerForm = $("registerForm");

        if (loginForm) {
            loginForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const spinner = $("loginSpinner");
                if (spinner) spinner.classList.remove("hidden");

                const email = $("loginEmail").value.trim();
                const password = $("loginPassword").value;

                try {
                    if (API_BASE) {

                        const r = await fetch(`${API_BASE}/auth/login`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ email, password })
                        });
                        const data = await r.json();
                        if (!r.ok) throw new Error(data.message || "Erro ao logar");
                        sessionStorage.setItem("sp_token", data.token || "token");
                    } else {

                        await new Promise(r => setTimeout(r, 900));
                        sessionStorage.setItem("sp_token", "simulated-token");
                    }

                    window.location.href = "dashboard.html";
                } catch (err) {
                    alert("Erro no login: " + (err.message || err));
                } finally {
                    if (spinner) spinner.classList.add("hidden");
                }
            });
        }

        if (registerForm) {
            registerForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const spinner = $("registerSpinner");
                if (spinner) spinner.classList.remove("hidden");

                const name = $("regName").value.trim();
                const email = $("regEmail").value.trim();
                const password = $("regPassword").value;

                try {
                    if (API_BASE) {
                        const r = await fetch(`${API_BASE}/auth/register`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ name, email, password })
                        });
                        const data = await r.json();
                        if (!r.ok) throw new Error(data.message || "Erro ao cadastrar");
                        alert("Cadastro realizado!");
                        window.location.href = "login.html";
                        return;
                    } else {
                        await new Promise(r => setTimeout(r, 1100));
                        const users = JSON.parse(localStorage.getItem("sp_users") || "[]");
                        users.push({ name, email, password });
                        localStorage.setItem("sp_users", JSON.stringify(users));
                        alert("Cadastro simulado realizado!");
                        window.location.href = "login.html";
                    }
                } catch (err) {
                    alert("Erro no cadastro: " + (err.message || err));
                } finally {
                    if (spinner) spinner.classList.add("hidden");
                }
            });
        }
    }

    function bindDashboard() {
        if (!location.pathname.endsWith("dashboard.html")) return;

        const token = sessionStorage.getItem("sp_token");
        if (!token) { alert("Você precisa estar logado."); window.location.href = "login.html"; return; }

        const lb = $("logoutBtn");
        if (lb) lb.addEventListener("click", () => {
            sessionStorage.removeItem("sp_token");
            window.location.href = "login.html";
        });

        document.querySelectorAll(".side-link").forEach(btn => {
            btn.addEventListener("click", (ev) => {
                document.querySelectorAll(".side-link").forEach(s => s.classList.remove("active"));
                btn.classList.add("active");
                const view = btn.getAttribute("data-view");
                showView(view);
            });
        });

        document.querySelectorAll("[data-action='open']").forEach(b => {
            b.addEventListener("click", () => {
                const target = b.getAttribute("data-target");
                const sideBtn = Array.from(document.querySelectorAll(".side-link")).find(x => x.getAttribute("data-view") === target);
                if (sideBtn) sideBtn.click();
            });
        });

        const companyForm = $("companyForm");
        if (companyForm) companyForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const spinner = $("companySpinner"); if (spinner) spinner.classList.remove("hidden");

            const name = $("companyName").value.trim();
            const owner = $("companyOwner").value.trim();
            const email = $("companyEmail").value.trim();

            if (!name) { alert("Nome da empresa é obrigatório."); if (spinner) spinner.classList.add("hidden"); return; }

            try {
                const companies = JSON.parse(localStorage.getItem("sp_companies") || "[]");
                const id = Date.now().toString(36);
                companies.push({ id, name, owner, email, createdAt: new Date().toISOString() });
                localStorage.setItem("sp_companies", JSON.stringify(companies));
                alert("Empresa salva!");
                companyForm.reset();
                refreshCompanies();
                updateCards();
            } catch (err) {
                alert("Erro ao salvar empresa.");
            } finally {
                if (spinner) spinner.classList.add("hidden");
            }
        });

        const qForm = $("questionnaireForm");
        if (qForm) qForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const spinner = $("questionnaireSpinner"); if (spinner) spinner.classList.remove("hidden");

            const companyId = $("qCompanySelect").value;
            if (!companyId) { alert("Selecione uma empresa."); if (spinner) spinner.classList.add("hidden"); return; }

            const answers = {
                q1: $("q1").value,
                q2: $("q2").value,
                q3: $("q3").value
            };
            let riskPoints = 0;
            Object.values(answers).forEach(v => { if (v === "no") riskPoints += 1; });

            const questionnaires = JSON.parse(localStorage.getItem("sp_questionnaires") || "[]");
            const id = Date.now().toString(36);
            questionnaires.push({ id, companyId, answers, riskPoints, createdAt: new Date().toISOString() });
            localStorage.setItem("sp_questionnaires", JSON.stringify(questionnaires));

            setTimeout(() => {
                if (spinner) spinner.classList.add("hidden");
                alert("Questionário salvo!");
                const sideBtn = Array.from(document.querySelectorAll(".side-link")).find(x => x.getAttribute("data-view") === "reports");
                if (sideBtn) sideBtn.click();
                renderReports();
            }, 700);
            updateCards();
        });

        refreshCompanies();
        populateCompanySelect();
        renderReports();
        updateCards();

        showView("home");
    }

    function showView(viewName) {
        document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
        const el = document.getElementById("view-" + viewName);
        if (el) el.classList.add("active");

        if (viewName === "questionnaire") populateCompanySelect();
        if (viewName === "home") updateCards();
    }

    function refreshCompanies() {
        const container = $("companyList");
        if (!container) return;
        const companies = JSON.parse(localStorage.getItem("sp_companies") || "[]");
        container.innerHTML = "";
        companies.forEach(c => {
            const div = document.createElement("div");
            div.className = "company-item";
            div.innerHTML = `<div>
            <strong>${escapeHtml(c.name)}</strong><br><small class="muted">${c.owner || ''} ${c.email ? '• ' + c.email : ''}</small>
          </div>
          <div>
            <button class="btn-ghost" data-action="select" data-id="${c.id}">Selecionar</button>
          </div>`;
            container.appendChild(div);
        });

        container.querySelectorAll("button[data-action='select']").forEach(b => {
            b.addEventListener("click", () => {
                const id = b.getAttribute("data-id");

                const sideBtn = Array.from(document.querySelectorAll(".side-link")).find(x => x.getAttribute("data-view") === "questionnaire");
                if (sideBtn) {
                    sideBtn.click();
                    setTimeout(() => {
                        const sel = $("qCompanySelect");
                        if (sel) sel.value = id;
                    }, 80);
                }
            });
        });
    }

    function populateCompanySelect() {
        const sel = $("qCompanySelect");
        if (!sel) return;
        const companies = JSON.parse(localStorage.getItem("sp_companies") || "[]");
        sel.innerHTML = `<option value="">-- selecione --</option>`;
        companies.forEach(c => {
            const opt = document.createElement("option");
            opt.value = c.id;
            opt.textContent = c.name;
            sel.appendChild(opt);
        });
    }

    function renderReports() {
        const container = $("reportsContainer");
        if (!container) return;
        const questionnaires = JSON.parse(localStorage.getItem("sp_questionnaires") || "[]");
        const companies = JSON.parse(localStorage.getItem("sp_companies") || "[]");
        container.innerHTML = "";

        if (questionnaires.length === 0) {
            container.innerHTML = `<div class="report-card"><p>Nenhum relatório disponível.</p></div>`;
            return;
        }

        const grouped = {};
        questionnaires.forEach(q => {
            if (!grouped[q.companyId]) grouped[q.companyId] = [];
            grouped[q.companyId].push(q);
        });

        Object.keys(grouped).forEach(cid => {
            const company = companies.find(c => c.id === cid) || { name: "Empresa desconhecida" };
            const list = grouped[cid];
            const latest = list[list.length - 1];
            const avgRisk = Math.round(list.reduce((s, q) => s + q.riskPoints, 0) / list.length * 100) / 100;
            const riskLabel = riskToLabel(avgRisk);

            const div = document.createElement("div");
            div.className = "report-card";
            div.innerHTML = `<h3>${escapeHtml(company.name)}</h3>
          <p><strong>Último questionário:</strong> ${new Date(latest.createdAt).toLocaleString()}</p>
          <p><strong>Média de risco:</strong> ${avgRisk} (${riskLabel})</p>
          <p><a class="btn-ghost" href="#" data-cid="${cid}" data-action="viewDetails">Ver detalhes</a></p>`;
            container.appendChild(div);
        });

        container.querySelectorAll("[data-action='viewDetails']").forEach(b => {
            b.addEventListener("click", (ev) => {
                ev.preventDefault();
                const cid = b.getAttribute("data-cid");
                showReportDetails(cid);
            });
        });
    }

    function showReportDetails(companyId) {
        const questionnaires = JSON.parse(localStorage.getItem("sp_questionnaires") || "[]").filter(q => q.companyId === companyId);
        const companies = JSON.parse(localStorage.getItem("sp_companies") || "[]");
        const company = companies.find(c => c.id === companyId) || { name: "Empresa" };

        const container = $("reportsContainer");
        container.innerHTML = `<div class="report-card">
        <h3>Relatórios — ${escapeHtml(company.name)}</h3>
        <p><strong>Total de avaliações:</strong> ${questionnaires.length}</p>
        <ol>
          ${questionnaires.map(q => `<li>${new Date(q.createdAt).toLocaleString()} — Pontos de risco: ${q.riskPoints}</li>`).join("")}
        </ol>
        <p><button id="backReports" class="btn-ghost">Voltar</button></p>
      </div>`;

        $("backReports").addEventListener("click", () => renderReports());
    }

    function updateCards() {
        const comps = JSON.parse(localStorage.getItem("sp_companies") || "[]");
        const qs = JSON.parse(localStorage.getItem("sp_questionnaires") || "[]");
        $("card-companies-count").textContent = comps.length;
        $("card-questionnaires-count").textContent = qs.length;
        const avg = qs.length ? (qs.reduce((s, q) => s + q.riskPoints, 0) / qs.length).toFixed(2) : "—";
        $("card-risk").textContent = avg;
    }

    function riskToLabel(avg) {
        if (avg === "—") return "Sem dados";
        const v = parseFloat(avg);
        if (v <= 0.5) return "Baixo";
        if (v <= 1.5) return "Médio";
        return "Alto";
    }

    function escapeHtml(s) {
        if (!s) return "";
        return String(s).replace(/[&<>"']/g, function (m) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]); });
    }

})();
