# My Threat Model (WhatsMyThreatModel.com)

A free, open-source web app to help plan your privacy journey by highlighting what you care most about. Get personalized next steps and find apps you can use to achieve your goals with confidence and clarity. Your answers and results are 100% confidential; data is never generated or transmitted. You can even cut your internet connection and the survey still works!

Designed with privacy newcomers in mind.

## Try it

Visit: **[https://whatsmythreatmodel.com](https://whatsmythreatmodel.com)**

## Privacy-first Design

Everything runs in browser, and no data is ever transmitted. Zero trackers or analytics on site. Survey results are stored in the browser's local and session storage.

One feature of the app allows a person to compare their results with someone else. This is accomplished by encoding results in a URL fragment. Anyone with the link can see the results, so use discretion accordingly.

## Survey Logic Overview

The app starts by screening users for high-risk situations, then presents up to 35 scenarios with additional follow-up questions triggered conditionally based on prior responses. Each scenario/question is tied to one of eight categories: Physical Security, Digital Accounts and Devices, Communications, Financial, Data Brokers, Government & Political, Health, and Social Media. Users respond to each scenario by indicating the level of importance it holds for them (Not Important, Somewhat Important, and Very Important). Scenarios influence final scores; follow-ups do not— they only affect personalized recommendations in final results.

Upon completion of the survey, a user is presented with a "dashboard". Along with an overall calculated tier, additional data points are presented: a radar chart, categorical breakdowns, suggested next steps, number of helpful tools to consider, and more. Some tiles can be clicked on for additional information or analysis.

## Self-Hosting

Extraordinarily simple. Simply download the files and open the HTML pages in a browser. 

## Credits & Licenses

- Site code: AGPL-3.0 (see `LICENSE`)
- Vendored dependencies and illustration credits: see `THIRD-PARTY-NOTICES`
- Tool logos and names belong to their respective owners; their presence is informational, not endorsement

## Contributing

Issues and suggestions welcome via GitHub Issues. The app is in its infancy, and we are eager for ways to improve it.

## Artificial Intelligence Disclosure

The concept, logic, and aesthetic was designed by Signal Jam. Code was written with the help of Proton Lumo.
