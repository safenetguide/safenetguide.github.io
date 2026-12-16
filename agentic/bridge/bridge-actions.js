// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// This site shares one read: the public packages and prices, which the public page shows
// anyway. Nothing here can see the page or what one visitor did on it.
import { App } from "../script.js";

/**
 * Shares this site's public package data with the agent sites that call its network.
 */
class BridgeActions {
  /**
   * Every site on the web. The read below returns only what the public page shows:
   * package names, lengths and prices, with no visitor's data.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readPackagesAction());
  }

  /**
   * Describe the shared read of the public packages.
   *
   * :return: The action definition.
   */
  static readPackagesAction() {
    return {
      // The page's own action has the same name, so the network's instructions fit both.
      name: "get_studio_state",
      description: "Read MRDX Ad Studio's public packages: ids, names, lengths, prices and what each is best for, and the most videos one brief may ask for. This is the public page data only; it has nothing from a visitor's session, no quote and no brief. Changes nothing. Call it before answering about a package or a price.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readPackages,
    };
  }

  /**
   * Return the public packages.
   *
   * :return: The packages with their prices, and the quantity limit.
   */
  static readPackages() {
    return {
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
      currency: "USD",
      note: "Public package data only. Prices are in US dollars. A brief is prepared on this site's own page.",
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
