document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const onPremLoadElement = document.getElementById('onPremLoad');
    const onPremBar = document.getElementById('onPremBar');
    const submitBtn = document.getElementById('submitJobBtn');
    const dropZone = document.getElementById('drop-zone');
    const canvas = document.getElementById('orbitalCanvas');
    const cloudCore = document.getElementById('cloudCore');
    
    // New Feature Elements
    const themeToggle = document.getElementById('themeToggle');
    const burstToggle = document.getElementById('burstToggle');
    const thresholdSlider = document.getElementById('thresholdSlider');
    const thresholdValue = document.getElementById('thresholdValue');
    const logsTerminal = document.getElementById('logsTerminal');
    const jobTableBody = document.getElementById('jobTableBody');
    const tooltip = document.getElementById('nodeTooltip');
    const bellBtn = document.getElementById('bellBtn');
    const notifDropdown = document.getElementById('notifDropdown');
    const notifBadge = document.getElementById('notifBadge');
    const notifList = document.getElementById('notifList');

    // System State
    let onPremJobs = 0;
    let MAX_ON_PREM_CAPACITY = 10;
    let BURST_THRESHOLD = 0.7; // 70% Default
    let autoScaleEnabled = true;
    let cloudJobs = 0;
    let jobNodes = [];
    let jobCounter = 1000;
    let notifications = [];

    // Initialize Chart.js
    const ctx = document.getElementById('usageChart').getContext('2d');
    const usageChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array(15).fill(''),
            datasets: [
                { label: 'CPU Usage (%)', borderColor: '#00f0ff', backgroundColor: 'rgba(0, 240, 255, 0.1)', data: Array(15).fill(0), tension: 0.4, fill: true, pointRadius: 0 },
                { label: 'Network Wait (ms)', borderColor: '#ff00ea', backgroundColor: 'rgba(255, 0, 234, 0.1)', data: Array(15).fill(0), tension: 0.4, fill: true, pointRadius: 0 }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 0 },
            scales: {
                y: { min: 0, max: 100, grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#aaa' } },
                x: { grid: { display: false } }
            },
            plugins: { legend: { labels: { color: '#ccc' } } }
        }
    });

    // Logging System
    function addLog(msg, type = 'info') {
        const time = new Date().toLocaleTimeString('en-US', { hour12: false });
        const span = document.createElement('div');
        span.innerHTML = `<span class="log-time">[${time}]</span> <span class="log-${type}">${msg}</span>`;
        logsTerminal.appendChild(span);
        logsTerminal.scrollTop = logsTerminal.scrollHeight;
    }

    function addNotification(msg) {
        notifications.push(msg);
        notifBadge.textContent = notifications.length;
        const li = document.createElement('li');
        li.textContent = msg;
        notifList.prepend(li); // add to top
    }

    // Toggle Handlers
    themeToggle.addEventListener('change', (e) => {
        if (e.target.checked) {
            document.body.classList.add('light-mode');
            addLog("System switched to Light Mode", "info");
        } else {
            document.body.classList.remove('light-mode');
            addLog("System switched to Dark Mode", "info");
        }
        Chart.defaults.color = e.target.checked ? '#333' : '#ccc';
        usageChart.update();
    });

    burstToggle.addEventListener('change', (e) => {
        autoScaleEnabled = e.target.checked;
        addLog(`Auto-Scaling (Cloud Burst) ${autoScaleEnabled ? 'ENABLED' : 'DISABLED'}`, autoScaleEnabled ? 'info' : 'warn');
    });

    thresholdSlider.addEventListener('input', (e) => {
        thresholdValue.textContent = e.target.value;
        BURST_THRESHOLD = parseInt(e.target.value) / 100;
    });

    bellBtn.addEventListener('click', () => {
        notifDropdown.classList.toggle('hidden');
        if (!notifDropdown.classList.contains('hidden')) {
            notifBadge.textContent = "0"; // clear badge
            notifications = [];
        }
    });

    // Core Metrics & UI Update
    function updateMetrics() {
        const loadPercent = Math.min((onPremJobs / MAX_ON_PREM_CAPACITY) * 100, 100);
        onPremLoadElement.textContent = `${Math.round(loadPercent)}%`;
        onPremBar.style.width = `${loadPercent}%`;

        if (loadPercent > (BURST_THRESHOLD * 100)) {
            onPremBar.style.background = '#ff4444';
            onPremBar.style.boxShadow = '0 0 10px #ff4444';
        } else {
            onPremBar.style.background = 'var(--on-prem-color)';
            onPremBar.style.boxShadow = '0 0 10px var(--on-prem-color)';
        }

        if (cloudJobs > 0) {
            if (cloudCore.classList.contains('hidden')) {
                cloudCore.classList.remove('hidden');
                addLog("Cloud Nexus active! Workload redirected.", "burst");
                addNotification("Cloud Burst Event triggered.");
            }
        } else {
            if (!cloudCore.classList.contains('hidden')) {
                cloudCore.classList.add('hidden');
                addLog("Cloud Nexus standing by.", "info");
            }
        }
        renderTable();
    }

    function renderTable() {
        jobTableBody.innerHTML = '';
        jobNodes.filter(j => j.active).forEach(job => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>#${job.id}</td>
                <td>${job.priority}</td>
                <td class="${job.isCloud ? 'status-cloud' : 'status-running'}">Running</td>
                <td>${job.isCloud ? 'AWS East' : 'Local'}</td>
            `;
            jobTableBody.appendChild(tr);
        });
    }

    // Node interactions
    function handleNodeHover(e, nodeObj) {
        tooltip.innerHTML = `
            <strong>Job #${nodeObj.id}</strong><br>
            Priority: ${nodeObj.priority}<br>
            Location: ${nodeObj.isCloud ? 'Cloud' : 'On-Prem'}
        `;
        tooltip.style.left = `${e.pageX}px`;
        tooltip.style.top = `${e.pageY}px`;
        tooltip.classList.remove('hidden');
    }

    function handleNodeLeave() {
        tooltip.classList.add('hidden');
    }

    // Job Creation
    function createJob() {
        jobCounter++;
        const jobId = jobCounter;
        const i = jobNodes.length;
        const jobElement = document.createElement('div');
        jobElement.classList.add('job-node');
        canvas.appendChild(jobElement);
        
        let isBurst = false;
        if (onPremJobs >= (MAX_ON_PREM_CAPACITY * BURST_THRESHOLD)) {
            if (autoScaleEnabled) {
                isBurst = true;
            } else if (onPremJobs >= MAX_ON_PREM_CAPACITY) {
                addLog(`Job #${jobId} rejected. Queue full and bursting disabled!`, "warn");
                addNotification(`Warning: Job #${jobId} rejected`);
                canvas.removeChild(jobElement);
                return;
            }
        }

        let nodeObj = {
            id: jobId,
            element: jobElement,
            isCloud: isBurst,
            priority: Math.random() > 0.8 ? 'High' : 'Normal',
            angle: Math.random() * 360,
            orbit: (i % 2 === 0) ? 110 : 175,
            speed: (Math.random() * 0.4 + 0.3) * (i % 2 === 0 ? 1 : 0.8),
            active: true
        };

        // Tooltip Listeners
        jobElement.addEventListener('mouseenter', (e) => handleNodeHover(e, nodeObj));
        jobElement.addEventListener('mousemove', (e) => handleNodeHover(e, nodeObj));
        jobElement.addEventListener('mouseleave', handleNodeLeave);

        jobNodes.push(nodeObj);
        addLog(`Job #${jobId} submitted (${nodeObj.priority} priority).`, "info");

        if (isBurst) {
            cloudJobs++;
            jobElement.classList.add('bursting');
        } else {
            onPremJobs++;
        }

        updateMetrics();

        // Job completion simulator
        setTimeout(() => {
            if (!nodeObj.active) return;
            nodeObj.active = false;
            
            if (nodeObj.isCloud) {
                cloudJobs--;
            } else {
                onPremJobs--;
            }
            
            jobElement.style.opacity = '0';
            jobElement.style.pointerEvents = 'none'; // stop hovers
            addLog(`Job #${nodeObj.id} completed successfully.`, "info");
            
            setTimeout(() => {
                if (jobElement.parentNode === canvas) canvas.removeChild(jobElement);
            }, 1000);
            
            updateMetrics();
        }, Math.random() * 6000 + 4000); // 4-10 sec
    }

    // Simulator Animation Loop
    function animate() {
        requestAnimationFrame(animate);
        jobNodes.forEach(node => {
            if (!node.active) return;
            node.angle += node.speed;
            
            if (node.isCloud) {
                // Orbit around cloud core (center at x=200, y=-100)
                const rad = node.angle * (Math.PI / 180);
                const x = 200 + Math.cos(rad) * 60;
                const y = -100 + Math.sin(rad) * 60;
                node.element.style.transform = `translate(${x}px, ${y}px)`;
            } else {
                // Orbit around on-prem
                const rad = node.angle * (Math.PI / 180);
                const x = Math.cos(rad) * node.orbit;
                const y = Math.sin(rad) * node.orbit;
                node.element.style.transform = `translate(${x}px, ${y}px)`;
            }
        });
    }
    
    // Live Chart Update Loop (Runs every second)
    setInterval(() => {
        const loadRatio = onPremJobs / MAX_ON_PREM_CAPACITY;
        let cpuVal = (loadRatio * 80) + (Math.random() * 20); // base load + jitter
        if(onPremJobs === 0) cpuVal = Math.random() * 5; // idle

        let netVal = (cloudJobs > 0) ? (50 + Math.random() * 40) : (10 + Math.random() * 10);

        usageChart.data.datasets[0].data.shift();
        usageChart.data.datasets[0].data.push(Math.min(cpuVal, 100));
        
        usageChart.data.datasets[1].data.shift();
        usageChart.data.datasets[1].data.push(Math.min(netVal, 100));
        
        usageChart.update();
    }, 1000);

    animate();
    addLog("System Initialized.", "info");

    // Events
    submitBtn.addEventListener('click', () => {
        createJob(); createJob(); createJob();
    });

    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => { dropZone.classList.remove('dragover'); });
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault(); dropZone.classList.remove('dragover');
        createJob();
    });
});
