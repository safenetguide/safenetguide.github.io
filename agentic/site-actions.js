// Registers MRDX Ad Studio's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, the page object script.js exports, so the
// assistant and the page's own forms share one set of rules.
import { App } from "./script.js";

/**
 * Describes the studio page's operations as actions the agents can call.
 *
 * The runtime checks arguments against inputSchema before execute runs, and asks the
 * visitor to confirm "irreversible" actions first. Operations refuse bad input by
 * returning {ok: false, reason, field} and change nothing then.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.getQuoteAction());
    actions.register(SiteActions.submitBriefAction());
  }

  /**
   * Describe the read action that returns the packages and the page's state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_studio_state",
      description: "Read the real packages on this page with their ids, lengths, prices and what each is best for, the most videos one brief may ask for, the last quote and the last brief sent in this tab, the page's own sentences about prices and the demo, and the page version. Call it before answering about a package, a price or what the page offers, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the read that works out a price.
   *
   * :return: The action definition.
   */
  static getQuoteAction() {
    return {
      name: "get_quote",
      description: "Work out what a number of videos costs in one package. Call it for any total, and never multiply a price yourself. Takes a package id from website_get_studio_state and how many videos (1 to the maxQuantity it returns). Returns the unit price, the quantity and the total in US dollars, or ok false with a reason. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["packageId", "quantity"],
        properties: {
          packageId: {
            type: "string",
            enum: App.catalogIds(),
            description: "Package id from website_get_studio_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: App.MAX_QUANTITY,
            description: "How many videos.",
          },
        },
      },
      execute: SiteActions.getQuote,
    };
  }

  /**
   * Work the price out through the page's own calculator.
   *
   * :param args: The validated arguments with packageId and quantity.
   * :return: The quote, or a refusal.
   */
  static getQuote(args) {
    return App.page.getQuote(args);
  }

  /**
   * Describe the irreversible action that sends the brief.
   *
   * :return: The action definition.
   */
  static submitBriefAction() {
    return {
      name: "submit_brief",
      description: "Prepare a brief email to the studio for one package and a number of videos. Call it only when the visitor asks for it, and only with their name and email plus the package and quantity they chose; brand, product link and notes are optional. It changes nothing that was sent: it prepares an email draft from the visitor to the studio and shows it on the page, where the visitor opens it in their own email app and presses send. In the turn you call it, first call website_get_studio_state and wait for its result: this needs that version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion. Returns the request code, the draft and the mailto: address.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "email", "packageId", "quantity", "expectedVersion"],
        properties: {
          name: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "The visitor's name, as they gave it.",
          },
          email: {
            type: "string",
            minLength: 3,
            maxLength: 120,
            description: "The email address the studio replies to, as the visitor gave it.",
          },
          packageId: {
            type: "string",
            enum: App.catalogIds(),
            description: "Package id from website_get_studio_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: App.MAX_QUANTITY,
            description: "How many videos.",
          },
          brand: {
            type: "string",
            maxLength: 80,
            description: "The brand or product, when the visitor gave one.",
          },
          link: {
            type: "string",
            maxLength: 200,
            description: "The product link, when the visitor gave one. It must start with http:// or https://.",
          },
          notes: {
            type: "string",
            maxLength: 400,
            description: "What the ad should say, when the visitor gave it.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The page version from website_get_studio_state in this turn.",
          },
        },
      },
      execute: SiteActions.submitBrief,
    };
  }

  /**
   * Send the brief through the same function the page's own form uses.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The request code and what was sent, or a refusal.
   * :raises Error: Only on an unexpected failure; the runtime then reports "unknown".
   */
  static submitBrief(args) {
    const result = App.page.submitBrief(args);
    if (result && result.ok) {
      App.renderDraft(result);
    }
    return result;
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
