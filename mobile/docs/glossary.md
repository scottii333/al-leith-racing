# Glossary (plain-language word list)

**In plain words:** short, everyday explanations of the technical words used in these docs. If a doc uses a word you don't know, look here first.

| Word | What it means |
|---|---|
| **Accessibility** | Making the app usable by everyone, including people who are blind, have low vision, or find small buttons hard to tap. |
| **API** | A set of "doors" a server offers so the app can ask for or send data. |
| **App bundle** | The finished app file that gets installed on a phone. Anyone can open it up and read what is inside, so no secrets may be put in it. |
| **Authentication** | Proving who you are (signing in). |
| **Backend** | The computers on the internet that store the data and decide who may see it. The phone app is the "front". |
| **Breakpoint** | A screen width where the layout changes, for example from a phone layout to a tablet layout. |
| **Build** | Turning the code into an installable app. |
| **CI** | A robot that runs the checks automatically every time code is saved to the shared repository. |
| **CRUD matrix** | A grid that says, for each table and each kind of person, who may Create, Read, Update or Delete rows. Ours is in [database.md](./database.md). |
| **Component** | A reusable piece of screen, such as a button. |
| **Dependency** | Someone else's code that our app uses, such as a library. It needs to be kept up to date. |
| **Development build** | Our own developer version of the app, installed on the simulator or phone. It can use every phone feature, unlike the Expo Go app. We use it since 2026-11-06. |
| **Data flow diagram (DFD)** | A picture of where data travels: people, the steps that handle it, and the places it is kept. |
| **Diagram** | A picture of how things connect. Ours are written as text (Mermaid) so they stay in the docs and can be updated like any other file. |
| **ERD (entity relationship diagram)** | The standard picture of a database: each table as a box with its fields, and lines for how tables link. |
| **EAS** | Expo's online service that builds the app and sends it to the App Store and Google Play. |
| **Environment** | A separate copy of the whole setup: development (our own computers, fake data), preview (testers) and production (the real app with real data). |
| **Expo** | The toolkit our app is built with. **Expo Go** is a free app that runs our app quickly for testing without building it. |
| **Feature** | One thing the app does for a person, for example "sign in". |
| **Key (API key)** | A password-like text that lets an app talk to a service. A *public* key is safe to put in the app; a *secret* key must never be. |
| **Lint / linter** | A robot that reads the code and complains about mistakes or breaking our rules, like a spell-checker for code. |
| **Maestro** | A tool that taps through the app like a person and checks what appears on screen. |
| **Migration** | A saved, numbered instruction that changes the database (for example "add a table"). Run in order, the same way everywhere. |
| **Mermaid** | The way our diagrams are drawn from plain text. |
| **NativeWind / Tailwind** | A way of styling the app using short class names such as `bg-primary` (the main colour as background). |
| **Over-the-air update** | Sending a small fix to phones without going through the App Store again. Only for words, images and screen code, never for new phone features. |
| **STRIDE** | A checklist of six ways an attacker can misuse a system (Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege), checked on every arrow that crosses a trust boundary. |
| **Trust boundary** | A line where data passes from a place we do not control (a phone, the internet) to one we do. Everything crossing it is checked. |
| **UUID** | A long id that cannot be guessed from another one. We plan UUIDv7, which also sorts by time. |
| **Postgres** | A very common, trusted database. The same database can be hosted by many companies. |
| **Provider** | A company that hosts our backend. Ours is Amazon's AWS ([decision 0035](./decisions/0035-aws-only.md)). |
| **AWS** | Amazon Web Services: the company that runs our server, database, sign-in, files and notifications. |
| **Cognito** | AWS's sign-in service: keeps the accounts and passwords and gives out the sign-in pass. |
| **ECS Fargate** | AWS's way of running our server in a sealed box (container) without managing computers. |
| **RDS** | AWS's managed database. Ours is PostgreSQL. |
| **S3 / CloudFront** | S3 keeps files (photos, videos). CloudFront sends them quickly to phones. |
| **AppSync Events** | AWS's live channels: our server sends a message and open apps receive it at once. |
| **SNS** | AWS's service that hands push notifications to Apple and Google. |
| **CDK** | A way to write the whole AWS setup as code, so it can be rebuilt and reviewed. |
| **Row-level security (RLS)** | Rules inside the database that decide which rows each person may see, so even a bug in the app cannot leak other people's data. |
| **Screen** | One page of the app. |
| **Seed data** | Fake sample data used in development so the app is usable without real people's information. |
| **Secure storage** | The phone's locked box for sensitive things such as the sign-in token. |
| **Simulator** | A pretend phone that runs on a computer. |
| **Supabase** | A hosting company that provides a Postgres database, sign-in and file storage in one place. Used only as a practice copy on this computer until the switch to AWS; then removed. |
| **Token (sign-in)** | A temporary pass the server gives the app after sign-in, so the person need not type the password again. |
| **Token (design)** | A named design value, such as "the main colour". All design values live in one file. |
| **TypeScript** | A stricter version of JavaScript that catches many mistakes before the app runs. |
| **Unit test** | A small automatic check that one piece of logic gives the right answer. |
| **WCAG** | The international rulebook for accessible websites and apps. We follow level AA. |
| **Right-to-left (RTL)** | Arabic is read from right to left, so the whole layout must mirror. |
