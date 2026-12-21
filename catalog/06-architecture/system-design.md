# System design

- **Transactional outbox**: save the outgoing message in the same transaction as the data, and send it after. Fits when: a write must also send an email, an event or a call, and neither may happen without the other. https://microservices.io/patterns/data/transactional-outbox.html
- **Saga**: a workflow across services as a chain of local steps, each with a step that undoes it, run by one coordinator or by events. Fits when: one action spans several services or providers. https://microservices.io/patterns/data/saga.html
- **Compensating transaction**: the undo for a step already done, when a later step fails. Fits when: deciding how a half-finished run is reversed. https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction
