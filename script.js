const themeButton = document.querySelector("#themeButton");
const messageButton = document.querySelector("#messageButton");
const calmMessage = document.querySelector("#calmMessage");
const infoCards = document.querySelectorAll(".info-card");
const researchItems = document.querySelectorAll(".research-list article");

const testButton = document.querySelector("#testButton");
const startButton = document.querySelector("#startButton");
const randomButton = document.querySelector("#randomButton");
const flow = document.querySelector("#flow");
const volume = document.querySelector("#volume");
const flowValue = document.querySelector("#flowValue");
const volumeValue = document.querySelector("#volumeValue");
const statusText = document.querySelector("#status");
const soundCircle = document.querySelector("#soundCircle");

const breathingButton = document.querySelector("#breathingButton");
const breathingCircle = document.querySelector("#breathingCircle");

const messages = [
  "Take a slow breath.",
  "Relax your shoulders.",
  "Listen to the sound around you.",
  "You do not need to rush.",
  "Close your eyes for a moment."
];

themeButton.addEventListener("click", () => {
  document.body.classList.toggle("light-theme");
});

messageButton.addEventListener("click", () => {
  calmMessage.textContent =
    messages[Math.floor(Math.random() * messages.length)];
});

infoCards.forEach((card) => {
  card.addEventListener("click", () => {
    card.classList.toggle("open-card");
  });
});

researchItems.forEach((item) => {
  const button = item.querySelector(".research-title");
  button.addEventListener("click", () => {
    item.classList.toggle("open");
  });
});

let audioContext = null;
let masterGain = null;
let ambientNodes = [];
let ambientPlaying = false;

function getAudioContext() {
  if (!audioContext) {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      throw new Error("Web Audio API is not supported.");
    }

    audioContext = new AudioContextClass();
  }

  return audioContext;
}

async function resumeAudio() {
  const context = getAudioContext();

  if (context.state === "suspended") {
    await context.resume();
  }

  return context;
}

async function playTestSound() {
  try {
    const context = await resumeAudio();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(440, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.45, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.75);

    statusText.textContent =
      "Test sound played. If you heard a beep, audio is working.";
  } catch (error) {
    statusText.textContent =
      "Audio could not start. Try Chrome or Edge and check that the tab is not muted.";
    console.error(error);
  }
}

function createAmbientSound(context) {
  masterGain = context.createGain();
  const filter = context.createBiquadFilter();

  masterGain.gain.value = 0.0001;
  filter.type = "lowpass";
  filter.frequency.value = 1500;
  filter.Q.value = 0.8;

  const frequencies = [110, 164.81, 220];
  const types = ["sine", "triangle", "sine"];
  const levels = [0.55, 0.22, 0.12];

  ambientNodes = frequencies.map((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = types[index];
    oscillator.frequency.value = frequency;
    gain.gain.value = levels[index];

    oscillator.connect(gain);
    gain.connect(filter);
    oscillator.start();

    return { oscillator, gain };
  });

  filter.connect(masterGain);
  masterGain.connect(context.destination);
}

function updateAmbientSound() {
  flowValue.textContent = flow.value + "%";
  volumeValue.textContent = volume.value + "%";

  const flowAmount = Number(flow.value) / 100;
  const volumeAmount = Number(volume.value) / 100;

  soundCircle.style.filter =
    `brightness(${1 + flowAmount * 0.55})`;

  if (!audioContext || !masterGain || ambientNodes.length === 0) {
    return;
  }

  const now = audioContext.currentTime;
  const newFrequencies = [
    90 + flowAmount * 100,
    135 + flowAmount * 145,
    180 + flowAmount * 190
  ];

  ambientNodes.forEach((node, index) => {
    node.oscillator.frequency.setTargetAtTime(
      newFrequencies[index],
      now,
      0.15
    );
  });

  const targetVolume = ambientPlaying
    ? 0.10 + volumeAmount * 0.38
    : 0.0001;

  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.exponentialRampToValueAtTime(
    Math.max(targetVolume, 0.0001),
    now + 0.12
  );
}

async function toggleAmbientSound() {
  try {
    const context = await resumeAudio();

    if (ambientNodes.length === 0) {
      createAmbientSound(context);
    }

    ambientPlaying = !ambientPlaying;
    updateAmbientSound();

    startButton.textContent = ambientPlaying
      ? "Stop Ambient Sound"
      : "Start Ambient Sound";

    statusText.textContent = ambientPlaying
      ? "Ambient sound is playing."
      : "Ambient sound is stopped.";

    soundCircle.classList.toggle("active", ambientPlaying);
  } catch (error) {
    statusText.textContent =
      "Audio could not start. Try Chrome or Edge and check your device volume.";
    console.error(error);
  }
}

testButton.addEventListener("click", playTestSound);
startButton.addEventListener("click", toggleAmbientSound);

randomButton.addEventListener("click", () => {
  flow.value = 35 + Math.floor(Math.random() * 66);
  volume.value = 55 + Math.floor(Math.random() * 36);
  updateAmbientSound();
});

flow.addEventListener("input", updateAmbientSound);
volume.addEventListener("input", updateAmbientSound);

let breathing = false;
let breathingTimer;

breathingButton.addEventListener("click", () => {
  breathing = !breathing;

  if (breathing) {
    breathingCircle.classList.add("breathe");
    breathingButton.textContent = "Stop Breathing";
    breathingCircle.textContent = "Breathe In";

    let inhale = true;
    breathingTimer = setInterval(() => {
      inhale = !inhale;
      breathingCircle.textContent =
        inhale ? "Breathe In" : "Breathe Out";
    }, 4000);
  } else {
    breathingCircle.classList.remove("breathe");
    breathingButton.textContent = "Start Breathing";
    breathingCircle.textContent = "Ready";
    clearInterval(breathingTimer);
  }
});

volume.value = 75;
updateAmbientSound();
