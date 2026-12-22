// The library, lesson headers and search use one name for each instrument.
(function (EE) {
  "use strict";
  const D = EE.data;
  const instruments = {
    atomModel: ["ატომის მოდელი", "sparkle"],
    chargeGame: ["მუხტების თამაში", "bolt"],
    circuitSim: ["წრედის სიმულატორი", "bolt"],
    ledPolarity: ["შეაერთე LED სწორად", "bulb"],
    breadboardMap: ["ბრედბორდის რუკა", "list"],
    signals: ["ციფრული და ანალოგური სიგნალი", "bolt"],
    boardMap: ["Arduino Uno — დაფის რუკა", "cpu"],
    setupLoopCounter: ["რამდენჯერ სრულდება?", "refresh"],
    sensorCards: ["სენსორების ბარათები", "sparkle"],
    servo: ["სერვომოტორის კუთხე", "refresh"],
    ldrSlider: ["ფოტორეზისტორი: სინათლე ↔ წინაღობა", "bulb"],
    ohmCalc: ["ომის კანონის კალკულატორი", "bolt"],
    codeTracer: ["კოდის ტრასერი", "step"],
    virtualArduino: ["ვირტუალური Arduino და LED", "bulb"],
    msConverter: ["მილიწამი ↔ წამი", "clock"],
    potentiometer: ["პოტენციომეტრი და analogRead()", "refresh"],
    ifElseTracer: ["if/else ტრასერი", "step"],
    blinkSim: ["Blink-ის სიმულაცია", "bulb"],
    sensorGuess: ["ამოიცანი სენსორი სურათით", "target"],
    ledResistor: ["LED-ის დაცვა: აირჩიე რეზისტორი", "bulb"],
    compareBoards: ["რომელი დაფა შეძლებს?", "target"],
    digitalReadSim: ["ვირტუალური ღილაკი და digitalRead()", "hand"],
    exprEval: ["გამოთვალე ნაბიჯ-ნაბიჯ", "list"],
    logicSwitches: ["ლოგიკური ოპერატორები", "bolt"],
    ifElsePlayground: ["if/else — შეცვალე ცვლადები", "step"],
    twoLedSim: ["ორი LED — იწინასწარმეტყველე!", "bulb"]
  };
  const practical = {
    grade: "10", href: "lessons/esp-now/index.html", illustration: "radio", glyph: "cpu",
    title: "ორი ESP32: ღილაკი ერთზე, LED მეორეზე",
    sub: "ESP-NOW · პრაქტიკული სამუშაო: წრედი, კოდი, გაშვება"
  };
  const simulations = [];
  const topics = [];
  const lessons = [];
  const simulationHref = (id, key) => "#/lab/" + id + "/" + key;
  for (const grade of D.gradeIds) {
    for (const { id, title } of D.ownLessons(grade)) {
      const href = "#/" + grade + "/lesson/" + id;
      const entry = { grade, id, title, href, glyph: "book" };
      lessons.push(entry);
      const blocks = EE.LESSONS[id]?.blocks || [];
      blocks.forEach(([type, value, opts], index) => {
        if (type === "h") topics.push({ ...entry, title: value, parent: title, href: href + "/topic/" + index, glyph: "layers" });
        if (type !== "w" || !instruments[value]) return;
        const [label, glyph] = instruments[value];
        simulations.push({ grade, id, title: label, parent: title, key: value, glyph, opts, href: simulationHref(id, value), lessonHref: href });
      });
    }
  }
  EE.catalog = { lessons, simulations, simulationHref, topics, practical, instruments };
})(window.EE);
