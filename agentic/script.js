// MRDX Ad Studio's page: the packages, the price calculator and the brief form.
// The page's own buttons and forms, and the assistant (site-actions.js and site.js),
// call the same methods on App.page, so both follow one set of rules.
// The page object keeps its state in page memory and needs no DOM.

/**
 * Runs the MRDX Ad Studio page.
 *
 * One instance, App.page, exists per page. Its operations check their whole input
 * first and refuse by returning {ok: false, reason, field}, changing nothing then.
 */
export class App {
  /**
   * The studio's packages. Prices are whole US dollars, as the studio quotes them.
   * This is the data the assistant reads.
   */
  static PACKAGES = [
    {
      id: "ad-15",
      name: "15-second video ad",
      seconds: 15,
      price: 60,
      bestFor: "Reels, Shorts and TikTok",
      summary: "One short ad with a hook, the product and a closing frame.",
    },
    {
      id: "ad-30",
      name: "30-second video ad",
      seconds: 30,
      price: 120,
      bestFor: "Feed posts and YouTube pre-roll",
      summary: "One longer ad with room for a story and a call to action.",
    },
    {
      id: "ugc",
      name: "UGC-style video ad",
      seconds: 30,
      price: 90,
      bestFor: "Ads that should look like a real person's phone video",
      summary: "One ad shot in a creator style, made to feel unpolished on purpose.",
    },
    {
      id: "logo",
      name: "Logo animation",
      seconds: 5,
      price: 50,
      bestFor: "Intros, outros and channel branding",
      summary: "One animated logo sting for the start or end of a video.",
    },
  ];

  /**
   * The most videos one brief may ask for.
   */
  static MAX_QUANTITY = 10;

  /**
   * A plain email test: something, an @, something, a dot and two or more letters.
   */
  static EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /**
   * The page object that the page, site-actions.js and site.js share. Set below.
   */
  static page = null;

  /**
   * Start with no quote and no request, at version 0.
   */
  constructor() {
    this.version = 0;
    this.latestQuote = null;
    this.latestRequest = null;
  }

  /**
   * The package ids, for the actions' enum so a model cannot invent one.
   *
   * :return: The ids in page order.
   */
  static catalogIds() {
    return App.PACKAGES.map((entry) => entry.id);
  }

  /**
   * Find one package by id.
   *
   * :param id: The package id.
   * :return: The package, or null.
   */
  static packageById(id) {
    return App.PACKAGES.find((entry) => entry.id === id) || null;
  }

  /**
   * Format a whole-dollar price the way the page shows it.
   *
   * :param dollars: The amount in US dollars.
   * :return: The text, such as "$120".
   */
  static money(dollars) {
    return `$${dollars}`;
  }

  /**
   * Read today from the clock, since the page may stay open past midnight.
   *
   * :return: The date as YYYY-MM-DD and the same day with its weekday.
   */
  static today() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return {
      date: `${now.getFullYear()}-${month}-${day}`,
      day: new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(now),
    };
  }

  /**
   * A short request code, such as MRDX-7K2Q. Letters that look like digits are left out.
   *
   * :return: The code.
   */
  static newCode() {
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let index = 0; index < 4; index += 1) {
      code += letters[Math.floor(Math.random() * letters.length)];
    }
    return `MRDX-${code}`;
  }

  /**
   * The page state the assistant reads.
   *
   * :return: The packages, the last quote and request, the page facts and the version.
   */
  getState() {
    return {
      today: App.today(),
      currency: "USD",
      packages: App.PACKAGES.map((entry) => ({
        id: entry.id,
        name: entry.name,
        seconds: entry.seconds,
        price: entry.price,
        priceText: App.money(entry.price),
        bestFor: entry.bestFor,
        summary: entry.summary,
      })),
      maxQuantity: App.MAX_QUANTITY,
      latestQuote: this.latestQuote === null ? null : { ...this.latestQuote },
      latestRequest: this.latestRequest === null ? null : { ...this.latestRequest },
      pageFacts: this.pageFacts(),
      version: this.version,
    };
  }

  /**
   * The sentences that only the page's HTML holds, so the assistant can quote them.
   *
   * :return: The facts by topic, or an empty object when there is no page.
   */
  pageFacts() {
    const facts = {
      prices: "price-note",
      demo: "demo-note",
      howItWorks: "how-steps",
    };
    const out = {};
    if (typeof document === "undefined") {
      return out;
    }
    for (const [topic, id] of Object.entries(facts)) {
      const element = document.getElementById(id);
      if (element) {
        out[topic] = (element.textContent || "").trim();
      }
    }
    return out;
  }

  /**
   * Work out the price for one package and a number of videos. This changes nothing.
   *
   * :param args: The package id and how many videos.
   * :return: The unit price, the quantity and the total, or a refusal.
   */
  getQuote(args) {
    const pkg = App.packageById(args.packageId);
    if (!pkg) {
      return {
        ok: false,
        reason: "Unknown package id. Use an id from website_get_studio_state.",
        field: "packageId",
      };
    }
    const quantity = args.quantity === undefined ? 1 : args.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > App.MAX_QUANTITY) {
      return {
        ok: false,
        reason: `Choose between 1 and ${App.MAX_QUANTITY} videos.`,
        field: "quantity",
      };
    }
    const total = pkg.price * quantity;
    const quote = {
      packageId: pkg.id,
      packageName: pkg.name,
      unitPrice: pkg.price,
      unitPriceText: App.money(pkg.price),
      quantity: quantity,
      total: total,
      totalText: App.money(total),
      currency: "USD",
    };
    this.latestQuote = quote;
    return { ok: true, ...quote };
  }

  /**
   * Check a brief without changing anything. This is the read-only check the
   * confirmation dialog and the page's own form both use.
   *
   * :param args: The brief as the visitor gave it.
   * :return: The details for the dialog, or a refusal with the field to ask about.
   */
  checkBrief(args) {
    const name = String(args.name === undefined ? "" : args.name).trim();
    if (!name) {
      return { ok: false, reason: "Please give your name.", field: "name" };
    }
    if (name.length > 80) {
      return { ok: false, reason: "Keep the name to 80 characters or fewer.", field: "name" };
    }
    const email = String(args.email === undefined ? "" : args.email).trim();
    if (!App.EMAIL.test(email)) {
      return {
        ok: false,
        reason: "Please give a valid email address, such as name@example.com.",
        field: "email",
      };
    }
    if (email.length > 120) {
      return { ok: false, reason: "Keep the email to 120 characters or fewer.", field: "email" };
    }
    const pkg = App.packageById(args.packageId);
    if (!pkg) {
      return {
        ok: false,
        reason: "Unknown package id. Use an id from website_get_studio_state.",
        field: "packageId",
      };
    }
    const quantity = args.quantity === undefined ? 1 : args.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > App.MAX_QUANTITY) {
      return {
        ok: false,
        reason: `Choose between 1 and ${App.MAX_QUANTITY} videos.`,
        field: "quantity",
      };
    }
    const brand = String(args.brand === undefined ? "" : args.brand).trim();
    if (brand.length > 80) {
      return { ok: false, reason: "Keep the brand name to 80 characters or fewer.", field: "brand" };
    }
    const link = String(args.link === undefined ? "" : args.link).trim();
    if (link && !/^https?:\/\//i.test(link)) {
      return {
        ok: false,
        reason: "The product link must start with http:// or https://.",
        field: "link",
      };
    }
    if (link.length > 200) {
      return { ok: false, reason: "Keep the link to 200 characters or fewer.", field: "link" };
    }
    const notes = String(args.notes === undefined ? "" : args.notes).trim();
    if (notes.length > 400) {
      return { ok: false, reason: "Keep the notes to 400 characters or fewer.", field: "notes" };
    }
    const total = pkg.price * quantity;
    return {
      ok: true,
      packageId: pkg.id,
      packageName: pkg.name,
      quantity: quantity,
      unitPrice: pkg.price,
      total: total,
      totalText: App.money(total),
      name: name,
      email: email,
      brand: brand,
      link: link,
      notes: notes,
      details: {
        "Package": `${pkg.name} × ${quantity}`,
        "Total": `${App.money(total)} USD`,
        "Name": name,
        "Email": email,
        "Brand": brand || "Not given",
      },
    };
  }

  /**
   * The address the prepared brief email goes to.
   */
  static DRAFT_TO = "safenetguide@tutamail.com";

  /**
   * Build the email draft for one checked brief: the subject, the body the visitor
   * sends, and the mailto: address that opens it in the visitor's own email app.
   *
   * :param check: The checked brief from checkBrief().
   * :param code: The request code.
   * :return: The subject, the body and the mailto: address.
   */
  static draftFor(check, code) {
    const lines = [
      "Hi MRDX Ad Studio,",
      "",
      "I would like a video ad. Here is my brief:",
      "",
      `Request code: ${code}`,
      `Package: ${check.packageName}`,
      `How many videos: ${check.quantity}`,
      `Total shown on your site: ${check.totalText} USD`,
      `Name: ${check.name}`,
      `Email: ${check.email}`,
      `Brand or product: ${check.brand || "Not given"}`,
      `Product link: ${check.link || "Not given"}`,
      `Notes: ${check.notes || "Not given"}`,
      "",
      "This brief was prepared on your website. Please reply to this email with the next steps.",
      "",
      check.name,
    ];
    const subject = `Video ad brief ${code} - ${check.packageName} x ${check.quantity}`;
    const body = lines.join("\n");
    const mailto = `mailto:${App.DRAFT_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return { subject: subject, body: body, mailto: mailto };
  }

  /**
   * Show the prepared draft on the page, so the visitor can open it or copy it. Runs in
   * the browser only.
   *
   * :param result: The result of submitBrief().
   */
  static renderDraft(result) {
    if (typeof document === "undefined" || !result || !result.ok) {
      return;
    }
    const note = document.getElementById("brief-draft-note");
    const pre = document.getElementById("brief-draft");
    const actions = document.getElementById("brief-draft-actions");
    const link = document.getElementById("brief-draft-link");
    if (pre) {
      pre.textContent = `To: ${result.draftTo}\nSubject: ${result.draftSubject}\n\n${result.draftBody}`;
      pre.hidden = false;
    }
    if (link) {
      link.href = result.mailto;
    }
    if (note) {
      note.hidden = false;
    }
    if (actions) {
      actions.hidden = false;
    }
  }

  /**
   * Send the brief, through the same function the page's own form uses.
   *
   * :param args: The checked brief, with the version the visitor saw.
   * :return: The request code and what was sent, or a refusal.
   */
  submitBrief(args) {
    if (args.expectedVersion !== this.version) {
      return {
        ok: false,
        reason: "The page changed since you read it. Read the state again and send the brief once more.",
        field: "expectedVersion",
      };
    }
    const check = this.checkBrief(args);
    if (!check.ok) {
      return check;
    }
    const code = App.newCode();
    const draft = App.draftFor(check, code);
    this.latestRequest = {
      code: code,
      name: check.name,
      email: check.email,
      packageId: check.packageId,
      packageName: check.packageName,
      quantity: check.quantity,
      total: check.total,
      totalText: check.totalText,
      brand: check.brand,
      link: check.link,
      notes: check.notes,
      subject: draft.subject,
      body: draft.body,
      mailto: draft.mailto,
      preparedAt: new Date().toISOString(),
    };
    this.version += 1;
    return {
      ok: true,
      code: code,
      name: check.name,
      email: check.email,
      packageName: check.packageName,
      quantity: check.quantity,
      totalText: check.totalText,
      draftTo: App.DRAFT_TO,
      draftSubject: draft.subject,
      draftBody: draft.body,
      mailto: draft.mailto,
      note: "Nothing has been sent yet. The brief is prepared as an email draft from the visitor to the studio; the visitor reviews it in their own email app and presses send.",
    };
  }

  /**
   * Fill the selects and the package cards, and connect the page's own forms.
   * Runs in the browser only: the page object above needs no DOM.
   */
  mount() {
    const cards = document.getElementById("package-cards");
    if (cards) {
      cards.innerHTML = "";
      for (const entry of App.PACKAGES) {
        const card = document.createElement("article");
        card.className = "card";
        const title = document.createElement("h3");
        title.textContent = entry.name;
        const price = document.createElement("p");
        price.className = "price";
        price.textContent = App.money(entry.price);
        const unit = document.createElement("small");
        unit.textContent = " per video";
        price.append(unit);
        const summary = document.createElement("p");
        summary.textContent = entry.summary;
        const best = document.createElement("p");
        best.textContent = `Best for: ${entry.bestFor}.`;
        card.append(title, price, summary, best);
        cards.append(card);
      }
    }
    for (const id of ["quote-package", "brief-package"]) {
      const select = document.getElementById(id);
      if (!select) {
        continue;
      }
      select.innerHTML = "";
      for (const entry of App.PACKAGES) {
        const option = document.createElement("option");
        option.value = entry.id;
        option.textContent = `${entry.name} — ${App.money(entry.price)}`;
        select.append(option);
      }
    }
    const quoteForm = document.getElementById("quote-form");
    if (quoteForm) {
      quoteForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const result = App.page.getQuote({
          packageId: document.getElementById("quote-package").value,
          quantity: Number(document.getElementById("quote-quantity").value),
        });
        const out = document.getElementById("quote-result");
        out.className = result.ok ? "result" : "result error";
        out.textContent = result.ok
          ? `${result.packageName}: ${result.quantity} × ${result.unitPriceText} = ${result.totalText} USD.`
          : result.reason;
      });
    }
    const copyButton = document.getElementById("brief-copy");
    if (copyButton) {
      copyButton.addEventListener("click", async () => {
        const pre = document.getElementById("brief-draft");
        const text = pre ? pre.textContent : "";
        if (!text) {
          return;
        }
        try {
          await navigator.clipboard.writeText(text);
          copyButton.textContent = "Copied";
        } catch (error) {
          // Without the clipboard, select the text so the visitor can copy it.
          const range = document.createRange();
          range.selectNodeContents(pre);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          copyButton.textContent = "Press Ctrl+C";
        }
      });
    }
    const briefForm = document.getElementById("brief-form");
    if (briefForm) {
      briefForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const out = document.getElementById("brief-result");
        const result = App.page.submitBrief({
          name: document.getElementById("brief-name").value,
          email: document.getElementById("brief-email").value,
          packageId: document.getElementById("brief-package").value,
          quantity: Number(document.getElementById("brief-quantity").value),
          brand: document.getElementById("brief-brand").value,
          link: document.getElementById("brief-link").value,
          notes: document.getElementById("brief-notes").value,
          expectedVersion: App.page.version,
        });
        out.className = result.ok ? "result" : "result error";
        if (result.ok) {
          App.renderDraft(result);
          out.textContent = `Draft ready (${result.code}). Nothing has been sent yet.`;
          // Opened from this button press, so the browser allows the email app to open.
          window.location.href = result.mailto;
        } else {
          out.textContent = result.reason;
        }
      });
    }
  }
}

// Boot only in a browser. Node tests import this file for the page object.
if (typeof window !== "undefined") {
  App.page = new App();
  App.page.mount();
}
