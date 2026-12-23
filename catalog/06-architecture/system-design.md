# System design

## Diagrams kept as code

- **Mermaid**: diagrams written as text in Markdown, rendered by GitHub, GitLab and most editors without a server. Fits when: diagrams should live next to the code and render where it is read. https://mermaid.js.org
- **GitHub diagrams**: GitHub renders Mermaid, GeoJSON and STL blocks in Markdown files, issues and pull requests. Fits when: the repository is on GitHub and diagrams should show in review. https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams
- **PlantUML**: text-based diagrams of many kinds, rendered by a local or hosted server. Fits when: you need UML or deployment diagrams beyond what Mermaid draws. https://plantuml.com
- **C4 model**: a notation for software architecture at four levels (context, containers, components, code), with deployment views, so each box and line means one thing. Fits when: a team needs diagrams anyone can read without asking who drew them. https://c4model.com
- **C4-PlantUML**: C4 shapes and icon sets for cloud providers in PlantUML. Fits when: you draw C4 in PlantUML. https://github.com/plantuml-stdlib/C4-PlantUML
- **Structurizr**: C4 diagrams generated from one model written as code, so every view stays consistent. Fits when: several views of one system must agree. https://structurizr.com
- **D2**: a modern diagram language with automatic layouts and themes, rendered by a command-line tool. Fits when: you want text diagrams with better layout than Mermaid. https://d2lang.com
- **Infragram**: a VS Code extension that draws cloud architecture diagrams from Terraform configuration, for AWS, Google Cloud and Azure, including plan diffs. Fits when: the infrastructure is in Terraform and the diagram should follow it. https://marketplace.visualstudio.com/items?itemName=infragram.infragram
- **draw.io**: a free diagram editor whose files can be kept in the repo, with a VS Code extension to edit them there. Fits when: a diagram needs free layout but must still be versioned. https://www.drawio.com
- **Draw.io for VS Code**: edits .drawio and .drawio.svg files inside VS Code. Fits when: diagrams are kept as editable files beside the code. https://marketplace.visualstudio.com/items?itemName=hediet.vscode-drawio
- **Excalidraw**: a hand-drawn style whiteboard whose files can be saved in the repo. Fits when: quick sketches for discussion, not the reference diagram. https://excalidraw.com

## Workflows across systems

- **Transactional outbox**: save the outgoing message in the same transaction as the data, and send it after. Fits when: a write must also send an email, an event or a call, and neither may happen without the other. https://microservices.io/patterns/data/transactional-outbox.html
- **Saga**: a workflow across services as a chain of local steps, each with a step that undoes it, run by one coordinator or by events. Fits when: one action spans several services or providers. https://microservices.io/patterns/data/saga.html
- **Compensating transaction**: the undo for a step already done, when a later step fails. Fits when: deciding how a half-finished run is reversed. https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction

## To learn from

- **System Design 101**: ByteByteGo's index of short illustrated guides to the common parts of a system. Fits when: you want one picture of how a part works before drawing your own. https://github.com/ByteByteGoHq/system-design-101
- **System Design Primer**: each topic of system design with what it gains and what it costs. Fits when: weighing one choice against another. https://github.com/donnemartin/system-design-primer
