# Draw the system

How the parts fit is decided here, before they are built: what is built on a guess falls apart on its first real use. The map draws what you write on its System page, so the user sees it. If code is there, write what the code shows and ask nothing.

1. **Take what is settled** and ask none of it again: the stack in 06-architecture/technology-selection, and in the steps of 03-product-definition what ships first and what it has to hold up to.
2. **Cut it into as few parts as will do**: what people use, what runs without them, where things are kept, and each outside service it leans on. One more part is one more thing to run.
3. **Say what each needs from another.** Follow the main thing a person does from the first part to the last: every part it touches is in the list, every crossing is a need, and for each you know what the one who waits sees when the other end is slow or down.
4. **Write it** into the step under two headings of their own, a line each. They are the diagram: draw no other.

       ## Parts
       - <name>, <kind>, <tool>: <what it is for, in a few words>

       ## Needs
       - <part> > <part>: <what goes between them, in a few words>

   `<kind>` is a type as map/MAP.md has them (`web`, `mobile`, `service` and the rest), `database` where things are kept, or `not ours` for an outside service. No tool picked: leave it out. `- A > B, later: …` is what A tells B by itself, with nobody waiting. A name in Needs is one in Parts, letter for letter, and has no comma or colon in it. The Decision keeps the pattern in a sentence, and what happens when an end is down.
5. **Show it** before anything is built on it. Where the user is asked: the parts and what each needs in a few lines, then one short question: build on this, or which part should be another. Change the lines to what they answer.
