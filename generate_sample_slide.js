import fs from 'fs';
import path from 'path';

// Create a high-quality SVG slide representing a real Physics Wallah question slide
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs>
    <style>
      .title { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 32px; font-weight: 800; fill: #0F172A; }
      .pill { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 15px; font-weight: 700; fill: #4F46E5; }
      .text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 22px; font-weight: 500; fill: #334155; }
      .equation { font-family: "Georgia", serif; font-size: 44px; font-weight: 700; fill: #1E3A8A; font-style: italic; }
      .opt { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 24px; font-weight: 600; fill: #1E293B; }
      .opt-correct { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 24px; font-weight: 700; fill: #059669; }
    </style>
  </defs>

  <!-- Clean SmartBoard Canvas background -->
  <rect width="1280" height="720" fill="#FFFFFF" rx="16"/>
  <rect x="2" y="2" width="1276" height="716" fill="none" stroke="#E2E8F0" stroke-width="4" rx="14"/>

  <!-- Question Header Card -->
  <rect x="50" y="45" width="220" height="38" rx="19" fill="#EEF2FF" stroke="#C7D2FE" stroke-width="1.5"/>
  <text x="75" y="70" class="pill">PHYSICS • KINEMATICS</text>

  <text x="50" y="125" class="title">Question 04 — Motion in a Straight Line</text>
  
  <text x="50" y="180" class="text">The displacement of a particle, starting from rest (at t = 0), is given by:</text>

  <!-- Formula Highlight Box -->
  <rect x="50" y="220" width="480" height="90" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <text x="160" y="280" class="equation">s = 6t² - t³</text>

  <text x="50" y="360" class="text">Find the time t at which the velocity of the particle becomes zero again.</text>

  <!-- Multiple Choice Options -->
  <!-- Option A -->
  <rect x="50" y="420" width="220" height="65" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
  <text x="90" y="462" class="opt">(A)  2 s</text>

  <!-- Option B (Correct) -->
  <rect x="310" y="420" width="220" height="65" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
  <text x="350" y="462" class="opt">(B)  4 s</text>

  <!-- Option C -->
  <rect x="50" y="510" width="220" height="65" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
  <text x="90" y="552" class="opt">(C)  6 s</text>

  <!-- Option D -->
  <rect x="310" y="510" width="220" height="65" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
  <text x="350" y="552" class="opt">(D)  8 s</text>

  <!-- Vertical Divider for SmartBoard Solution Area -->
  <line x1="620" y1="40" x2="620" y2="680" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="8 8"/>

  <!-- Right Half Placeholder -->
  <rect x="660" y="45" width="180" height="38" rx="19" fill="#F0FDF4" stroke="#BBF7D0" stroke-width="1.5"/>
  <text x="685" y="70" style="font-family: -apple-system, sans-serif; font-size: 15px; font-weight: 700; fill: #16A34A;">LIVE SOLUTION</text>
  <text x="660" y="125" style="font-family: -apple-system, sans-serif; font-size: 26px; font-weight: 700; fill: #64748B;">Teacher Handwriting Area</text>
</svg>`;

fs.mkdirSync('sample_assets', { recursive: true });
fs.writeFileSync('sample_assets/pw_question.svg', svg);
console.log('Saved sample_assets/pw_question.svg');
