# Other people's work in nomiss

nomiss is under the MIT licence ([LICENSE](LICENSE)). Its binary also holds the
work below, each under its own licence. The JavaScript packages in the map page
have a list of their own, which the page's build writes: `ui/dist/licenses.md`
in the repository, the end of this file where nomiss is installed (`nomiss path`
prints the folder).

The logos on the map come from Simple Icons and belong to their owners. They
name the tools a project uses and mean no endorsement.

## Under the MIT licence

In the program:

- `equivalent`: Copyright (c) 2016--2023, by the indexmap authors
- `hashbrown`: Copyright (c) 2016 Amanieu d'Antras
- `indexmap`: Copyright (c) 2016--2017, by the indexmap authors
- `itoa`, `zmij`: by David Tolnay
- `memchr`: Copyright (c) 2015 Andrew Gallant
- `regex-lite`: Copyright (c) 2014 The Rust Project Developers
- `serde_core`, `serde_json`: by Erick Tryzelaar and David Tolnay
- The Rust standard library: Copyright The Rust Project Developers (see https://thanks.rust-lang.org); its Unicode tables: Copyright 1991-2024 Unicode, Inc
- musl, in the Linux builds: Copyright (c) 2005-2020 Rich Felker, et al.

In the map page:

- Tailwind CSS: Copyright (c) Tailwind Labs, Inc.
- tw-animate-css: Copyright (c) 2025 Wombosvideo
- shadcn/ui, the components in `ui/src/components/ui`: Copyright (c) 2023 shadcn
- Pin UI (https://www.pinui.xyz): by Rachit Thakur. The dictation button in `ui/src/components/pinui`, and, written again
  for the page a guest comes to, the cord of its Lamp Switch in `src/server/join.html`
- procedural-sounds (https://github.com/m1ckc3s/procedural-sounds): Copyright (c) 2026 Mick Cesanek. The instruments and figures in `ui/src/sound.ts` are made after its own

```text
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Under the Apache License 2.0

- `lzma-rust2`: by its authors (https://github.com/hasenbanck/lzma-rust2), unchanged. The licence's text is in the map
  page's list, with class-variance-authority.

## Under the zlib licence

- `foldhash`: Copyright (c) 2024 Orson Peters

## Under the SIL Open Font License 1.1

- Inter, the page's typeface: Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)

```text
Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) Inter-Italic[opsz,wght].ttf: Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

## Used to build, not in the binary

`proc-macro2`, `quote`, `serde`, `serde_derive`, `syn` and `unicode-ident`.
