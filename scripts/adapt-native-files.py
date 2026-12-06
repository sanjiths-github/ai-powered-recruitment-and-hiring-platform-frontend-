from pathlib import Path

root = Path('src')
for path in root.rglob('*'):
    if path.suffix not in ('.ts', '.tsx') or path.name == 'random-id.ts':
        continue
    text = path.read_text(encoding='utf-8')
    if 'crypto.randomUUID()' in text:
        text = text.replace('crypto.randomUUID()', 'randomId()')
        marker = "'use client';"
        addition = "import { randomId } from '@/lib/random-id';\n"
        text = text.replace(marker, marker + '\n' + addition, 1) if marker in text else addition + text
        path.write_text(text, encoding='utf-8')

p = root / 'features/recruiter/messages/private-inbox.tsx'
s = p.read_text(encoding='utf-8')
a = s.index('      const url = URL.createObjectURL(blob);', s.index('async function download('))
b = s.index('\n    } catch', a)
s = s[:a] + '      await saveDownload(blob, file.name);' + s[b:]
p.write_text(s, encoding='utf-8')
p = root / 'features/recruiter/interviews/interview-detail.tsx'
s = p.read_text(encoding='utf-8')
s = s.replace("import { data, privateBlob }", "import { saveDownload } from '@/mobile/native';\nimport { data, privateBlob }")
a = s.index('      const url = URL.createObjectURL(blob),', s.index('const download = useMutation'))
b = s.index('\n    },', a)
s = s[:a] + "      await saveDownload(blob, kind === 'resume' ? (interview.resume?.name ?? 'resume.pdf') : 'interview.ics');" + s[b:]
p.write_text(s, encoding='utf-8')
p = root / 'features/recruiter/company/company-verification.tsx'
s = p.read_text(encoding='utf-8')
s = s.replace("'use client';", "'use client';\nimport { saveDownload } from '@/mobile/native';", 1)
a = s.index('                          const url = URL.createObjectURL(blob);')
b = s.index('\n                        })', a)
s = s[:a] + '                          return saveDownload(blob, doc.name);' + s[b:]
p.write_text(s, encoding='utf-8')
