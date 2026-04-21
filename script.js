const state = {
    sets: 0, reps: 0, rest: 0,
    tempo: [3, 1, 1, 1],
    currentSet: 1, currentRep: 1,
    phaseIndex: 0,
    timeLeft: 0,
    elapsedInSet: 0,
    totalSetSeconds: 0,
    timerInterval: null,
    animationFrame: null,
    startTime: 0,
    isResting: false
};

const phases = ["Eccentric", "Pause", "Concentric", "Hold"];
const phaseColors = ["#f59e0b", "#ef4444", "#19b4b0", "#3b82f6"];
const restColor = "#a855f7";
const circle = document.getElementById('progress-bar');
const radius = circle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;

circle.style.strokeDasharray = `${circumference} ${circumference}`;
circle.style.strokeDashoffset = circumference;

const setupScreen = document.getElementById('setup-screen');
const timerScreen = document.getElementById('timer-screen');

// UI Adjustment Logic
setupScreen.addEventListener('click', (e) => {
    const btn = e.target.closest('.adjust');
    if (!btn) return;
    const targetId = btn.getAttribute('data-target');
    const targetSpan = document.getElementById(targetId);
    const operation = btn.getAttribute('data-op');
    let val = parseInt(targetSpan.innerText);
    const minVal = (targetId === 'sets-input' || targetId === 'reps-input') ? 1 : 0;
    val = (operation === 'plus') ? val + 1 : Math.max(minVal, val - 1);
    targetSpan.innerText = val;
});

document.getElementById('start-btn').addEventListener('click', startWorkout);
document.getElementById('stop-btn').addEventListener('click', resetToSetup);

function startWorkout() {
    state.sets = parseInt(document.getElementById('sets-input').innerText);
    state.reps = parseInt(document.getElementById('reps-input').innerText);
    state.rest = parseInt(document.getElementById('rest').innerText);
    state.tempo = [
        parseInt(document.getElementById('ecc').innerText),
        parseInt(document.getElementById('pau').innerText),
        parseInt(document.getElementById('con').innerText),
        parseInt(document.getElementById('hol').innerText)
    ];

    state.currentSet = 1;
    state.currentRep = 1;
    state.phaseIndex = 0;
    state.isResting = false;
    
    const tempoTotal = state.tempo.reduce((a, b) => a + b, 0);
    state.totalSetSeconds = tempoTotal * state.reps;

    setupScreen.classList.add('hidden');
    timerScreen.classList.remove('hidden');
    
    startPhase();
}

function startPhase() {
    state.startTime = performance.now();
    state.duration = (state.isResting ? state.rest : state.tempo[state.phaseIndex]) * 1000;
    
    if (state.duration <= 0) {
        nextStep();
        return;
    }

    // Update Text
    document.getElementById('phase-display').innerText = state.isResting ? "REST" : phases[state.phaseIndex];
    document.getElementById('current-set').innerText = state.currentSet;
    document.getElementById('current-rep').innerText = state.currentRep;

    // UPDATE COLOR ACCORDING TO MOVEMENT
    const activeColor = state.isResting ? restColor : phaseColors[state.phaseIndex];
    circle.style.stroke = activeColor;
    
    // Optional: Make the big number match the phase color for better visibility
    document.getElementById('big-timer').style.color = activeColor;

    animate();
}

function animate() {
    const now = performance.now();
    const elapsed = now - state.startTime;
    const remaining = Math.max(0, state.duration - elapsed);
    
    // Update the big number (seconds)
    document.getElementById('big-timer').innerText = Math.ceil(remaining / 1000);

    // Smooth Progress Calculation
    if (!state.isResting) {
        // Progress through the whole set
        const completedPhasesDuration = state.tempo.slice(0, state.phaseIndex).reduce((a, b) => a + b, 0) * 1000;
        const completedRepsDuration = (state.currentRep - 1) * (state.tempo.reduce((a, b) => a + b, 0) * 1000);
        const totalElapsed = completedRepsDuration + completedPhasesDuration + elapsed;
        setProgressBar((totalElapsed / (state.totalSetSeconds * 1000)) * 100);
    } else {
        // Shrink bar during rest
        setProgressBar((remaining / state.duration) * 100);
    }

    if (elapsed < state.duration) {
        state.animationFrame = requestAnimationFrame(animate);
    } else {
        nextStep();
    }
}

function nextStep() {
    cancelAnimationFrame(state.animationFrame);
    
    if (state.isResting) {
        state.isResting = false;
        startPhase();
        return;
    }

    state.phaseIndex++;
    if (state.phaseIndex > 3) {
        state.phaseIndex = 0;
        state.currentRep++;
    }

    if (state.currentRep > state.reps) {
        if (state.currentSet >= state.sets) {
            alert("WORKOUT COMPLETE!");
            resetToSetup();
        } else {
            state.isResting = true;
            state.currentRep = 1;
            state.currentSet++;
            startPhase();
        }
    } else {
        startPhase();
    }
}

function setProgressBar(percent) {
    const offset = circumference - (Math.min(percent, 100) / 100 * circumference);
    circle.style.strokeDashoffset = offset;
}

function resetToSetup() {
    cancelAnimationFrame(state.animationFrame);
    setupScreen.classList.remove('hidden');
    timerScreen.classList.add('hidden');
    setProgressBar(0);
}