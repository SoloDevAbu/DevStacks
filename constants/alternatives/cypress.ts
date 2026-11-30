import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const CYPRESS_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "cypress",
  toolName: "Cypress",
  profile: {
    websiteUrl: "https://www.cypress.io",
    bestFor:
      "MIT-licensed end-to-end and component testing that runs inside the browser, with an interactive runner and time-travel debugging.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "macOS, Windows, Linux",
  },
  intro:
    "Cypress runs tests inside the browser next to the app, which makes failures easy to debug in its interactive runner. The test runner is MIT-licensed; recordings, analytics and parallel runs come from Cypress Cloud, whose free Starter plan has a small monthly test-result allowance. Teams look elsewhere for Safari coverage, multiple tabs and free parallelism (Playwright), the W3C WebDriver standard and a grid (Selenium, WebdriverIO), or plain browser automation for scraping and PDFs (Puppeteer).",
  stickWith: [
    "Your team values the interactive runner and time-travel debugging.",
    "You use component testing and end-to-end tests in one tool.",
    "Cypress Cloud's recordings and flake detection are part of your CI workflow.",
  ],
  switchWhen: [
    "You need Safari (WebKit), multiple tabs or cross-origin flows (Playwright).",
    "You want parallel runs and sharding without a paid dashboard (Playwright, WebdriverIO).",
    "You need real mobile devices or a WebDriver grid from a cloud vendor (Selenium, WebdriverIO).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Playwright",
      websiteUrl: "https://playwright.dev",
      toolSlug: "playwright",
      bestFor:
        "Cross-browser end-to-end testing for Chromium, Firefox and WebKit, with tracing and free parallel workers.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js, Python, Java, .NET",
      tags: ["Cross-browser", "Parallel"],
    },
    {
      name: "Selenium",
      websiteUrl: "https://www.selenium.dev",
      bestFor:
        "The W3C WebDriver standard with bindings for most languages and Selenium Grid.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Java, Python, C#, JavaScript, Ruby",
      tags: ["WebDriver", "Grid"],
    },
    {
      name: "WebdriverIO",
      websiteUrl: "https://webdriver.io",
      bestFor:
        "A Node.js framework for web and native mobile testing over WebDriver and WebDriver BiDi.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Mobile", "WebDriver"],
    },
    {
      name: "Puppeteer",
      websiteUrl: "https://pptr.dev",
      bestFor:
        "Google's Node.js library for automating Chrome and Firefox, for scraping, screenshots and PDFs.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Automation", "Chrome"],
    },
    {
      name: "Nightwatch.js",
      websiteUrl: "https://nightwatchjs.org",
      bestFor:
        "An all-in-one Node.js testing framework for end-to-end, component and mobile tests over WebDriver.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["WebDriver", "All-in-one"],
    },
    {
      name: "Vitest Browser Mode",
      websiteUrl: "https://vitest.dev/guide/browser",
      bestFor:
        "Running component tests in a real browser from Vitest, using Playwright or WebdriverIO underneath.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Component testing", "Vite"],
    },
  ],
}
