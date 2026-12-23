from openai import OpenAI

from models import Note


def answer(question):
    words = [word for word in question.lower().split() if len(word) > 3]
    found = [note for note in Note.query.order_by(Note.id.desc()).limit(500) if any(word in note.text.lower() for word in words)][:20]
    notes = "\n\n".join(f"{note.title}\n{note.text}" for note in found)
    reply = OpenAI().chat.completions.create(
        model="gpt-4o",
        messages=[
            {"role": "system", "content": "Answer from the user's notes below.\n\n" + notes},
            {"role": "user", "content": question},
        ],
    )
    return reply.choices[0].message.content
