# Architecture pattern

Styles to name in the step, with a reference to read. Most products start as
the first entry and stay there.

## How many pieces

- **Modular monolith**: one deployable, split inside into modules with clear boundaries that talk only through their public parts. Fits when: almost every new product; a module can leave later if a real reason appears. https://www.kamilgrzybek.com/blog/posts/modular-monolith-primer
- **Monolith first**: start whole, split only where use shows the seams. Fits when: the domain is new and its boundaries are still guesses. https://martinfowler.com/bliki/MonolithFirst.html
- **Web-queue-worker**: a web front, a queue, and a worker for slow jobs, as two deployables. Fits when: the app needs background work but not services. https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/web-queue-worker
- **Microservices**: small services, each deployed alone and owning its data. Fits when: several teams must ship independently, or parts need very different scaling; costly for a small team. https://martinfowler.com/articles/microservices.html
- **Service-oriented architecture (SOA)**: larger shared services behind contracts, often through an integration layer. Fits when: an organization joins existing systems. https://en.wikipedia.org/wiki/Service-oriented_architecture
- **Serverless**: functions run per request or event on a platform that scales them. Fits when: traffic is spiky or small and the work fits the platform's time limits. https://martinfowler.com/articles/serverless.html
- **Space-based**: processing units hold data in memory, replicated across a grid, with the database written behind. Fits when: very high, unpredictable load would swamp one database. https://en.wikipedia.org/wiki/Space-based_architecture
- **Peer-to-peer**: every node is both client and server, with no central one. Fits when: sharing between users must work without your servers. https://en.wikipedia.org/wiki/Peer-to-peer
- **Overview of styles**: Microsoft's guide comparing the main styles, their benefits and challenges. Fits when: choosing between styles. https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/

## Inside one deployable

- **Layered (n-tier)**: presentation, business and data layers, each calling only the one below. Fits when: a plain business app with a simple domain. https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/n-tier
- **Hexagonal (ports and adapters)**: the domain in the middle, with storage, web and providers plugged in through adapters. Fits when: the domain logic matters and should be testable without the database or framework. https://alistair.cockburn.us/hexagonal-architecture/
- **Clean architecture**: dependencies point inward to the domain; frameworks and storage are details at the edge. Fits when: as for hexagonal, with a named rule for every layer. https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html
- **Onion architecture**: rings around the domain model, outer rings depending on inner ones. Fits when: as for hexagonal, in teams that already use the term. https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/
- **Domain-driven design**: model the code on the business's own language and split it by bounded contexts. Fits when: the business rules are complex and change often. https://martinfowler.com/bliki/DomainDrivenDesign.html
- **Microkernel (plug-in)**: a small core with features added as plug-ins. Fits when: the product is extended by customers or third parties, or ships editions with different features. https://en.wikipedia.org/wiki/Plug-in_(computing)
- **MVC, MVP and MVVM**: ways to keep a user interface's state, view and logic apart. Fits when: choosing how a client app's screens are structured. https://martinfowler.com/eaaDev/uiArchs.html
- **Pipes and filters**: a task split into steps that each transform data and pass it on. Fits when: processing runs through stages, such as imports, media or data pipelines. https://learn.microsoft.com/en-us/azure/architecture/patterns/pipes-and-filters

## How the pieces talk and keep data

- **Event-driven**: producers publish events and consumers react, without knowing each other. Fits when: several parts react to the same change, or work can happen later. https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven
- **Publish-subscribe**: one message delivered to every subscriber through a broker. Fits when: one event must reach several consumers. https://learn.microsoft.com/en-us/azure/architecture/patterns/publisher-subscriber
- **Choreography**: each service reacts to events with no central coordinator. Fits when: a few services and a short flow; long flows get hard to follow. https://learn.microsoft.com/en-us/azure/architecture/patterns/choreography
- **CQRS**: separate models for reading and for writing. Fits when: reads and writes differ greatly in shape or load; adds complexity otherwise. https://martinfowler.com/bliki/CQRS.html
- **Event sourcing**: store every change as an event and derive the current state from them. Fits when: a full history is a requirement, such as money or audit trails; hard to remove later. https://martinfowler.com/eaaDev/EventSourcing.html
- **Lambda and Kappa**: ways to combine batch and stream processing of large data. Fits when: analytics over large event streams. https://en.wikipedia.org/wiki/Lambda_architecture
