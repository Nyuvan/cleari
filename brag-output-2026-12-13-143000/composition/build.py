import re, sys

p = 'index.html'
s = open(p).read()

# 1. strip wall-clock CSS transitions / animations
s = '\n'.join(l for l in s.split('\n') if not re.match(r'\s*(transition|animation):', l))

# 2. scene root visible; runtime clip owns visibility; drop .active rule
s = s.replace("""      justify-content: center;
      opacity: 0;
      pointer-events: none;
    }

    .scene.active {
      opacity: 1;
      pointer-events: auto;
    }
""", """      justify-content: center;
      opacity: 1;
      pointer-events: none;
      z-index: 1;
    }
""")

# 3. no negative z-index stacking
s = s.replace("      z-index: -1;\n", "      z-index: 0;\n")

# 4. hook markup: three static lines
s = s.replace('<div class="hook-text" id="hookText"></div>', """<div class="hook-text" id="hookText">
      <p class="hook-line">You get a lease renewal.</p>
      <p class="hook-line">You have to act.</p>
      <p class="hook-line">But nobody reads these properly.</p>
    </div>""")

# 5. hook line + check mark css
s = s.replace("""    .hook-word {
      display: inline-block;
      opacity: 0;
      transform: translateY(20px);
    }""", """    .hook-line { opacity: 0; margin: 0 0 0.4rem; }""")

# 6. progress chip: honest static label
s = s.replace('id="progressText">0 of 4 done<', 'id="progressText">Local preview<')

# 7. checkboxes -> static check marks driven by GSAP
for i in range(1, 5):
    s = s.replace(f'<input type="checkbox" class="check-box-demo" id="cb{i}">',
                  f'<span class="check-box-demo" id="cb{i}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></span>')
    s = s.replace(f'<label class="check-label-demo" for="cb{i}">', f'<span class="check-label-demo">')
s = s.replace('</label>\n            </div>\n            <div class="check-row-demo"', '</span>\n            </div>\n            <div class="check-row-demo"')
s = s.replace('</label>\n            </div>\n            <p style="font-size: 0.85rem', '</span>\n            </div>\n            <p style="font-size: 0.85rem')

s = s.replace("""    .check-box-demo:checked {""", """    .check-box-demo svg {
      width: 14px;
      height: 14px;
      stroke: var(--canvas);
      stroke-width: 3;
      opacity: 0;
    }

    .check-box-demo.done {
      background: var(--mint);
      border-color: var(--mint);
    }

    .check-box-demo:checked {""")

# 8. chat: prewritten sample exchange (revealed on the timeline)
s = s.replace("""          <div class="chat-msg-demo assistant" id="msgWelcome">
            <p class="chat-bubble-demo">Ask a question about your document. Answers come only from your document, with quoted evidence by page — and if something is not stated, I will say so.</p>
            <p class="chat-meta-demo"><span class="chip-demo chip-interpretation">Interpretation</span></p>
          </div>""", """          <div class="chat-msg-demo assistant" id="msgWelcome">
            <p class="chat-bubble-demo">Ask a question about your document. Answers come only from your document, with quoted evidence by page — and if something is not stated, I will say so.</p>
            <p class="chat-meta-demo"><span class="chip-demo chip-interpretation">Interpretation</span></p>
          </div>
          <div class="chat-msg-demo user" id="q1" style="opacity:0">
            <p class="chat-bubble-demo">What's the rent and when does it change?</p>
          </div>
          <div class="chat-msg-demo assistant" id="a1" style="opacity:0">
            <p class="chat-bubble-demo">The rent is £1,450/month from 1 February 2026, rising to £1,500/month (+£50) from 1 April 2026.</p>
            <p class="chat-meta-demo"><span class="chip-demo chip-fact">Stated in the document</span><span class="chip-demo chip-verified">Evidence: Rent</span><span class="chip-demo chip-verified">Evidence: Rent increase</span></p>
          </div>
          <div class="chat-msg-demo user" id="q2" style="opacity:0">
            <p class="chat-bubble-demo">What's the parking fee?</p>
          </div>
          <div class="chat-msg-demo assistant" id="a2" style="opacity:0">
            <p class="chat-bubble-demo">The document does not mention a parking fee. This information is not stated in the document.</p>
            <p class="chat-meta-demo"><span class="chip-demo chip-not">Not stated in the document</span></p>
          </div>""")

s = s.replace('max-height: 300px;\n      overflow-y: auto;', 'max-height: 620px;\n      overflow-y: hidden;')

# 9. root composition wrapper + scene clip class
s = s.replace('<body>', """<body>
  <div data-composition-id="cleari-brag" data-width="1920" data-height="1080" data-duration="175.6" style="position:relative;width:1920px;height:1080px;overflow:hidden">""")
s = s.replace('</body>', '  </div>\n</body>')
s = s.replace('<section class="scene"', '<section class="clip scene"')

# 10. timing attributes from the 175.6s narration
times = [(0, 3.6), (3.6, 7.2), (10.8, 24), (34.8, 21.6), (56.4, 18), (74.4, 30), (104.4, 24), (128.4, 21.6), (150, 25.6)]
for i, (start, dur) in enumerate(times, 1):
    s = re.sub(rf'(<section class="clip scene" id="scene{i}" data-start=")[\d.]+(" data-duration=")[\d.]+(")',
               rf'\g<1>{start}\g<2>{dur}\g<3>', s)

# 11. drop inert audio-glow element
s = s.replace("""  <!-- Audio reactive glow -->
  <div class="audio-glow" id="audioGlow"></div>
""", "")

# 12. replace the wall-clock script with a paused GSAP timeline
start = s.index('  <script type="module">')
end = s.index('  </script>', start) + len('  </script>')
timeline = """  <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
  <script>
    (function () {
      const EASE = 'power3.out';
      // beat-locked scene starts, matched to the 175.6s narration
      const T = { s1: 0, s2: 3.6, s3: 10.8, s4: 34.8, s5: 56.4, s6: 74.4, s7: 104.4, s8: 128.4, s9: 150 };
      const tl = gsap.timeline({ paused: true });
      const rise = (sel, at, dz, dur) =>
        tl.fromTo(sel, { opacity: 0, y: dz }, { opacity: 1, y: 0, duration: dur || 0.7, ease: EASE }, at);

      // slow ken-burns per scene so long narration holds never freeze
      const drift = [
        ['#scene1 .hook-text', T.s1, 3.6],
        ['#scene2 .hero-container', T.s2, 7.2],
        ['#scene3 .workspace-demo', T.s3, 24],
        ['#scene4 .evidence-library', T.s4, 21.6],
        ['#scene5 .shell > div', T.s5, 18],
        ['#scene6 .architecture-overlay', T.s6, 30],
        ['#scene7 .chat-panel-demo', T.s7, 24],
        ['#scene8 .limitations-grid', T.s8, 21.6],
        ['#scene9 .outro-container', T.s9, 25.6],
      ];
      drift.forEach(([sel, at, dur]) => {
        tl.fromTo(sel, { scale: 1 }, { scale: 1.025, duration: dur, ease: 'none' }, at);
      });

      // Scene 1 — hook
      gsap.utils.toArray('.hook-line').forEach((el, i) => {
        tl.fromTo(el, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.7, ease: EASE }, T.s1 + 0.2 + i * 1.05);
      });

      // Scene 2 — brand + hero
      tl.fromTo('#brandMarkLarge', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.4)' }, T.s2 + 0.15);
      rise('#heroTitle', T.s2 + 0.75, 26, 0.9);
      rise('#heroSubtitle', T.s2 + 1.5, 18, 0.9);

      // Scene 3 — upload, analysis, result desk
      rise('#loadingCard', T.s3 + 1.1, 20, 0.6);
      tl.to('#loadingBarFill', { width: '100%', duration: 5.4, ease: 'none' }, T.s3 + 2);
      ['#step1', '#step2', '#step3'].forEach((sel, i) => {
        tl.fromTo(sel, { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: 0.45, ease: EASE }, T.s3 + 2 + i * 1.7);
      });
      rise('#resultDesk', T.s3 + 7.2, 28, 0.8);
      tl.to(['#uploadZone', '#loadingCard'], { opacity: 0, duration: 0.5, ease: 'none' }, T.s3 + 7.2);
      tl.set(['#uploadZone', '#loadingCard'], { display: 'none' }, T.s3 + 7.8);
      tl.fromTo('.fact-tile-demo', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.28, ease: EASE }, T.s3 + 8.6);
      [['#deadline1', T.s3 + 11.2], ['#deadline2', T.s3 + 11.9], ['#deadline3', T.s3 + 12.6]].forEach(([sel, at]) => {
        tl.fromTo(sel, { opacity: 0, x: -16 }, { opacity: 1, x: 0, duration: 0.5, ease: EASE }, at);
      });

      // Scene 4 — evidence trace
      ['#evItem1', '#evItem2', '#evItem3'].forEach((sel, i) => {
        tl.fromTo(sel, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE }, T.s4 + 0.4 + i * 0.7);
      });
      ['#evItem1', '#evItem2', '#evItem3'].forEach((sel, i) => {
        const at = T.s4 + 4 + i * 6.5;
        tl.to(sel, { x: 14, duration: 0.4, ease: EASE }, at);
        tl.to(sel, { x: 0, duration: 0.4, ease: EASE }, at + 4.2);
      });

      // Scene 5 — deadlines + action map
      tl.to('#progressFill', { width: '100%', duration: 9, ease: 'none' }, T.s5 + 1.4);
      ['#cb1', '#cb2', '#cb3', '#cb4'].forEach((sel, i) => {
        const at = T.s5 + 2 + i * 2.4;
        tl.to(sel, { backgroundColor: '#5eead4', borderColor: '#5eead4', duration: 0.25, ease: EASE }, at);
        tl.to(sel + ' svg', { opacity: 1, duration: 0.3 }, at);
        tl.fromTo(sel, { scale: 1 }, { scale: 1.08, duration: 0.25, yoyo: true, repeat: 1 }, at);
      });

      // Scene 6 — architecture layers
      [['#layer1', T.s6 + 1.5], ['#layer2', T.s6 + 8], ['#layer3', T.s6 + 15]].forEach(([sel, at]) => {
        tl.fromTo(sel, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.8, ease: EASE }, at);
      });
      rise('#statusChips', T.s6 + 22.5, 16, 0.7);

      // Scene 7 — grounded chat (sample answers, labelled sample mode)
      rise('#msgWelcome', T.s7 + 0.3, 16, 0.6);
      tl.to('#msgWelcome', { opacity: 0, duration: 0.4 }, T.s7 + 3.2);
      tl.set('#msgWelcome', { display: 'none' }, T.s7 + 3.7);
      [['#q1', T.s7 + 3.2], ['#a1', T.s7 + 4.4], ['#q2', T.s7 + 11], ['#a2', T.s7 + 12.2]].forEach(([sel, at]) => {
        tl.fromTo(sel, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE }, at);
      });

      // Scene 8 — limits
      ['#lim1', '#lim2', '#lim3', '#lim4'].forEach((sel, i) => {
        tl.fromTo(sel, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.6, ease: EASE }, T.s8 + 0.5 + i * 1.2);
      });

      // Scene 9 — outro
      tl.fromTo('#brandMarkFinal', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.9, ease: EASE }, T.s9 + 0.6);
      rise('#taglineFinal', T.s9 + 1.6, 18, 0.8);

      window.__timelines = window.__timelines || {};
      window.__timelines['cleari-brag'] = tl;
    })();
  </script>"""
s = s[:start] + timeline + s[end:]

open(p, 'w').write(s)
print('ok', len(s.split('\n')), 'lines')
