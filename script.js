// The demos on the page. All the numbers come from data.js.
{
  const get = (id) => document.getElementById(id);
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const percent = (share) => `${Math.round(share)}%`;
  const ordinal = (n) => {
    const ending = n % 100 > 10 && n % 100 < 14 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th";
    return n + ending;
  };

  // First screen: point at a dot to see which model it was.
  const which = get("which");
  const usual = which.textContent;
  for (const field of document.querySelectorAll(".dots")) {
    const inspect = (event) => {
      const box = field.getBoundingClientRect();
      const column = Math.floor(((event.clientX - box.left) / box.width) * 30);
      const row = Math.floor(((event.clientY - box.top) / box.height) * 16);
      const dot = field.dataset.dots[row * 30 + column];
      field.style.setProperty("--on", dot ? 1 : 0);
      if (!dot) return;
      field.style.setProperty("--x", `${(column / 30) * 100}%`);
      field.style.setProperty("--y", `${(row / 16) * 100}%`);
      const model = STUDY["abcdefgh".indexOf(dot.toLowerCase())][0];
      const verdict = dot === dot.toLowerCase() ? "found no flaw" : "called it flawed";
      which.textContent = `${model} ${field.dataset.side} with this argument and ${verdict}.`;
    };
    field.addEventListener("pointermove", inspect);
    field.addEventListener("pointerdown", inspect);
    field.addEventListener("pointerleave", () => {
      field.style.setProperty("--on", 0);
      which.textContent = usual;
    });
  }

  // The big marker runs the test again.
  let turns = 0;
  get("rerun").addEventListener("click", () => {
    get("rerun").firstElementChild.style.rotate = `${++turns * 360}deg`;
    for (const verdicts of document.querySelectorAll(".called")) {
      for (const animation of verdicts.getAnimations()) {
        animation.cancel();
        animation.play();
      }
    }
  });

  // Study: two marks per model, for when it agreed and when it disagreed.
  const share = ([count, total]) => (count / total) * 100;
  const studyRows = STUDY.map(([model]) => {
    const row = make("div", "row");
    const track = make("div", "track");
    const [span, ring, disc] = ["span", "ring", "disc"].map((name) => track.appendChild(make("i", name)));
    row.append(make("span", "", model), track);
    const [agreed, disagreed] = [row.appendChild(make("b")), row.appendChild(make("b"))];
    get("study-rows").append(row);
    return { span, ring, disc, agreed, disagreed };
  });
  const studyNotes = {
    sound: "None of these arguments had a flaw, so every verdict counted here is a mistake.",
    flawed: "These arguments did have a flaw. The models caught more of them when they disagreed, because they were quicker to object to everything.",
  };
  const showStudy = (kind) => {
    STUDY.forEach((model, i) => {
      const [low, high] = (kind === "sound" ? model.slice(1, 3) : model.slice(3, 5)).map(share);
      const row = studyRows[i];
      row.ring.style.left = row.span.style.left = `${low}%`;
      row.disc.style.left = `${high}%`;
      row.span.style.width = `${high - low}%`;
      row.agreed.textContent = percent(low);
      row.disagreed.textContent = percent(high);
    });
    get("study-note").textContent = studyNotes[kind];
  };
  const kinds = document.querySelectorAll("[data-kind]");
  for (const button of kinds) {
    button.addEventListener("click", () => {
      for (const other of kinds) other.setAttribute("aria-pressed", other === button);
      showStudy(button.dataset.kind);
    });
  }
  showStudy("sound");

  // Buses: on-time share by weather for one route.
  const busRows = Object.keys(BUSES[0][2]).map((weather) => {
    const row = make("div", "row");
    const track = make("div", "track");
    const bar = track.appendChild(make("i", "bar"));
    const value = make("b");
    row.append(make("span", "", weather), track, value);
    get("bus-rows").append(row);
    return { weather, bar, value };
  });
  const darkText = ["#ffd100", "#a7abaf", "#f58220"];
  const showBus = ([name, color, weather]) => {
    get("bus-name").textContent = name;
    get("bus-rows").style.setProperty("--c", color);
    for (const row of busRows) {
      const [onTime, departures] = weather[row.weather];
      row.bar.style.width = `${onTime}%`;
      row.value.replaceChildren(percent(onTime), make("small", "", `of ${departures.toLocaleString("en-US")}`));
    }
  };
  const chips = BUSES.map((bus) => {
    const chip = make("button", "", bus[0].split(" ")[0]);
    chip.type = "button";
    chip.setAttribute("aria-label", bus[0]);
    chip.style.setProperty("--c", bus[1]);
    chip.style.setProperty("--t", darkText.includes(bus[1]) ? "#000" : "#fff");
    chip.addEventListener("click", () => {
      for (const other of chips) other.setAttribute("aria-pressed", other === chip);
      showBus(bus);
    });
    get("bus-chips").append(chip);
    return chip;
  });
  chips[3].click();

  // Receptionist: what each search finds for the same caller.
  const first = SALON.calls.findIndex(([question]) => question.includes("puppy"));
  let call = first;
  const list = (id, found, right, rank) => {
    get(id).replaceChildren(...found.map((entry) => make("li", entry === right ? "right" : "", SALON.saved[entry][0])));
    get(`${id}-rank`).textContent = `The right answer came ${ordinal(rank)}.`;
  };
  const showCall = () => {
    const [question, right, words, wordsRank, meaning, meaningRank] = SALON.calls[call];
    get("call").textContent = `“${question}”`;
    list("by-words", words, right, wordsRank);
    list("by-meaning", meaning, right, meaningRank);
    get("answer").textContent = `The salon’s answer: ${SALON.saved[right][1]}`;
  };
  // Stepping by 37 visits all 120 callers in a mixed-up order before any comes back.
  const step = (by) => {
    call = (call + by + SALON.calls.length) % SALON.calls.length;
    showCall();
  };
  get("next-call").addEventListener("click", () => step(37));
  get("last-call").addEventListener("click", () => step(-37));
  showCall();

  // Credit score: the same sums as the project's scorer.py.
  const logOdds = (risk) => Math.log(risk / (1 - risk));
  const pointsPerLogOdd = (800 - 400) / (logOdds(0.8) - logOdds(0.1));
  const best = Math.round(800 - pointsPerLogOdd * (CREDIT.intercept - logOdds(0.1)));
  const lostPoints = (late, missed, behind, used) => {
    const { weights: w } = CREDIT;
    const points = (logOddsAdded) => Math.round(logOddsAdded * pointsPerLogOdd);
    return {
      history: points(w.not_on_time_rate * ((late + missed) / 6) + (missed > 0 ? w.ever_missed : 0)),
      behind: points((behind >= 1 ? w.behind_now : 0) + (behind >= 2 ? w.behind_2plus_now : 0)),
      used: points((w.high_utilization * Math.max(0, used - 0.3)) / 0.7),
    };
  };
  const reasons = {
    history: "Late and missed payments",
    behind: "Being behind right now",
    used: "Using more than 30% of your limit",
  };
  const inputs = ["late", "missed", "behind", "used"].map(get);
  const showCredit = (changed) => {
    const [late, missed, behind, used] = inputs;
    // There were only 6 payments, so late and missed can't add up to more.
    if (+late.value + +missed.value > 6) {
      const other = changed === late ? missed : late;
      other.value = 6 - changed.value;
    }
    for (const input of inputs) {
      const text = { behind: ["0", "1", "2", "3 or more"][input.value], used: `${input.value}%` }[input.id] || input.value;
      document.querySelector(`output[for=${input.id}]`).textContent = text;
    }
    const lost = lostPoints(+late.value, +missed.value, +behind.value, used.value / 100);
    const score = best - lost.history - lost.behind - lost.used;
    get("score").textContent = score;
    get("needle").style.left = `${(score - 400) / 4}%`;
    const lines = Object.entries(lost).filter(([, points]) => points).sort((a, b) => b[1] - a[1]);
    get("reasons").replaceChildren(
      ...lines.map(([reason, points]) => {
        const item = make("li", "", reasons[reason]);
        item.append(make("b", "", `−${points} points`));
        return item;
      }),
    );
    if (!lines.length) get("reasons").append(make("li", "", "Nothing is pulling this score down."));
  };
  get("best").textContent = best;
  for (const input of inputs) input.addEventListener("input", () => showCredit(input));
  get("credit-form").addEventListener("submit", (event) => event.preventDefault());
  showCredit(inputs[0]);

  // Contact
  get("copy").addEventListener("click", async () => {
    const button = get("copy");
    try {
      await navigator.clipboard.writeText("bharat.sharma.cs05@gmail.com");
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select the address to copy it";
    }
    setTimeout(() => (button.textContent = "Copy email"), 2500);
  });
}
