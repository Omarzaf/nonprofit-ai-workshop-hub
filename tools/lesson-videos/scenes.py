"""Scene plans for each lesson. Every element is tied to the phrase in the narration where it appears."""
import math
from engine import *

import os
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'videos')
DOCX, ZIP, CSV, NSF, XLSX, MD = (C['blue'], 'DOCX'), (C['purple'], 'ZIP'), (C['forest2'], 'CSV'), (C['blaze'], 'CSV'), (C['teal'], 'XLSX'), (C['slate'], 'MD')

META = {
    '01': dict(n=1, name='Sample kit', where='Stop 1 of 6'),
    '02': dict(n=2, name='Agent or not', where='Stop 2 of 6'),
    '03': dict(n=3, name='Trifecta check', where='Stop 3 of 6'),
    '04': dict(n=4, name='Two models', where='Stop 4 of 6'),
    '05a': dict(n=5, name='Prompts and labs', where='Start: your AI use policy'),
    '05b': dict(n=5, name='Prompts and labs', where='Lab 1 of 6'),
    '05c': dict(n=5, name='Prompts and labs', where='Lab 2 of 6'),
    '05d': dict(n=5, name='Prompts and labs', where='Lab 3 of 6'),
    '05e': dict(n=5, name='Prompts and labs', where='Lab 4 of 6'),
    '05f': dict(n=5, name='Prompts and labs', where='Lab 5 of 6'),
    '05g': dict(n=5, name='Prompts and labs', where='Lab 6 of 6'),
    '06': dict(n=6, name='Sources', where='Stop 6 of 6'),
}

# small line icons for the three columns
def ic_auto(ctx, cx, cy):
    rgba(ctx, C['forest']); ctx.set_line_width(3)
    for k in range(8):
        a = k * math.pi / 4
        ctx.move_to(cx + math.cos(a) * 12, cy + math.sin(a) * 12); ctx.line_to(cx + math.cos(a) * 19, cy + math.sin(a) * 19)
    ctx.stroke(); ctx.arc(cx, cy, 12, 0, 2 * math.pi); ctx.stroke(); ctx.arc(cx, cy, 4.5, 0, 2 * math.pi); ctx.fill()

def ic_agent(ctx, cx, cy):
    rgba(ctx, C['forest']); ctx.set_line_width(3); ctx.arc(cx - 4, cy - 4, 12, 0, 2 * math.pi); ctx.stroke()
    ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.move_to(cx + 5, cy + 5); ctx.line_to(cx + 16, cy + 16); ctx.stroke()

def ic_person(ctx, cx, cy):
    rgba(ctx, C['forest']); ctx.arc(cx, cy - 8, 8, 0, 2 * math.pi); ctx.fill()
    ctx.set_line_width(3); ctx.arc(cx, cy + 18, 15, math.pi * 1.08, math.pi * 1.92); ctx.stroke()

def pip_corner(ctx, x, y, w, h, t):
    avatar(ctx, 'Pip', x + w - 52, y + 46, 22, t)


def build(vid):
    cues = load_cues(f'{SRC}/section-{vid}.vtt'); S = Script(cues); T = S.at
    L = []
    def start(ph): return max(0.0, T(ph) - 0.35)
    def sc(kind, t0, **kw):
        d = dict(type=kind, t0=t0, **kw); L.append(d); return d
    def it(ph, txt, **kw):
        d = dict(t=T(ph), text=txt); d.update(kw); return d
    def cd(ph, title, sub=None, icon=None, **kw):
        d = dict(t=T(ph), title=title, sub=sub, icon=icon); d.update(kw); return d
    def ln(ph, txt): return dict(t=T(ph), text=txt)

    if vid == '01':
        sc('title', 0, title='A whole nonprofit to practice on', sub='The sample kit gives every lab its files')
        sc('title', start('welcome to fernway'), title='Welcome to Fernway Institute', sub='A made-up nonprofit, with a few real parts')
        sc('cards', start('the kit holds one file'), title='One file for each lab', cols=4, h=96, items=[
            cd('a policy template', 'Policy template', 'Word', DOCX), cd('a draft grant proposal', 'Draft proposal', 'Problems inside', DOCX),
            cd('a working set of grant-writing', 'Grant-writing instructions', 'Reusable', ZIP), cd('a donor export', 'Donor export', '322 donors', CSV),
            cd('and a gift export', 'Gift export', '1,987 gifts', CSV), cd('real public award data', 'NSF award data', 'Real and public', NSF),
            cd('made-up analytics file', 'LinkedIn analytics', 'Made up', XLSX), cd('with a readme', 'README', 'One ZIP has it all', MD)])
        sc('compare', start('fernway, its donors and its partners'), title='Invented, and real on purpose', panes=[
            dict(t=T('fernway, its donors and its partners'), name='Invented', lines=[ln('fernway, its donors', 'Fernway, its donors and its partners'), ln('every email uses', 'Every email ends in example.org'), ln('a domain reserved', 'A domain that can never reach a real inbox')]),
            dict(t=T('some parts are real on purpose'), name='Real on purpose', lines=[ln('public award data from', 'Public award data from the National Science Foundation'), ln('a real, now-closed', 'A real grant call, now closed'), ln('real data has real messiness', 'Real data has real messiness')])])
        sc('bullets', start('the files contain realistic problems'), title='Problems planted on purpose', items=[
            it('an answer over its word', 'An answer over its word limit'), it('a lapsed donor who just gave', 'A lapsed donor who just gave'),
            it('a contract counted as a grant', 'A contract counted as a grant'), it('a missing day of', 'A missing day of data')])
        sc('quote', start('your job in each lab'), text='See whether the assistant catches them. Catch them yourself when it doesn’t.')
        sc('bullets', start('why practice on a fake nonprofit'), title='Why practice on a fake nonprofit?', items=[
            it('because your real donor list', 'Your real donor list stays out of tools you haven’t approved'),
            it('shared files also mean', 'A whole team, or a workshop, can compare results'),
            it('since the mistakes are known', 'Known mistakes show exactly what the assistant missed')])
        sc('checks', start('one kit, one file per lab'), title='The sample kit', items=[
            it('one file per lab', 'One file per lab'), it('invented people with real data', 'Invented people, real data'),
            it('mistakes waiting to be', 'Mistakes waiting to be caught'), it('start with the policy', 'Download it and start with the policy')])

    elif vid == '02':
        sc('title', 0, title='Agent, automation or person?', sub='Six everyday tasks, one question: who, or what, should do this?')
        auto_t = T('fixed automation does the same'); agent_t = T('an agent reads messy'); person_t = T('some tasks belong to a person')
        sc('columns', auto_t - .35, title='Who should do it?', cols=[
            dict(t=auto_t, name='Fixed automation', sub='Same steps, every time', icon=ic_auto),
            dict(t=agent_t, name='AI agent', sub='Messy information, judgment calls', icon=ic_agent),
            dict(t=person_t, name='A person', sub='Care or accountability', icon=ic_person)],
            chips=[dict(col=0, t=T('fixed automation. adding'), text='Receipt for every online gift'),
                   dict(col=0, t=T('a formula. ask an agent'), text='Add up attendance'),
                   dict(col=1, t=T('a good agent task'), text='Find ten foundations'),
                   dict(col=1, t=T('messy reading, low risk'), text='Scan newsletters for mentions'),
                   dict(col=2, t=T('belongs to a person with written'), text='Decide on rent help'),
                   dict(col=2, t=T('needs a human voice'), text='Reply to a grieving donor')])
        sc('compare', start('often the best answer'), title='Often the best answer combines them', panes=[
            dict(t=T('often the best answer'), name='Attendance', lines=[ln('an agent writes the attendance', 'An agent writes the formula once'), ln('then the spreadsheet runs', 'The spreadsheet runs it every month, for free')]),
            dict(t=T('an agent drafts the funder'), name='Funder shortlist', lines=[ln('an agent drafts the funder', 'An agent drafts the shortlist'), ln('then a person checks it', 'A person checks it')])])
        sc('quote', start('automation is usually the cheapest'), text='When the steps never change, reach for automation first.')
        sc('bullets', start('not sure which one fits'), title='Not sure which one fits?', numbered=True, items=[
            it('do the task by hand once', 'Do the task by hand once'), it('write down each step', 'Write down each step'),
            it('if the steps never change, automate', 'The steps never change? Automate them'),
            it('if you kept making judgment', 'Kept making judgment calls? Try an agent, and review its work')])
        sc('quote', start('reasonable people disagree'), text='Reasonable people disagree on some of these. Say why you chose what you chose.')
        sc('compare', start('why not use an agent for everything'), title='Why not an agent for everything?', panes=[
            dict(t=T('fixed automation does the same thing every time'), name='Fixed automation', good=T('for almost nothing') + .3, lines=[ln('fixed automation does the same thing', 'The same result every time'), ln('for almost nothing', 'Costs almost nothing')]),
            dict(t=T('an agent costs more'), name='AI agent', lines=[ln('an agent costs more', 'Costs more'), ln('can make different choices', 'Can choose differently on different days')])])
        sc('quote', start('and some decisions, like eligibility'), text='Some decisions need a person who can be held accountable.')
        sc('checks', start('if the answer should be the same'), title='Match the tool to the task', items=[
            it('if the answer should be the same', 'Same answer every time: automate it'),
            it('if it needs reading and judgment', 'Needs reading and judgment: try an agent'),
            it('if it\'s about care or eligibility', 'Care or eligibility: keep it with a person')])

    elif vid == '03':
        sc('title', 0, title='The lethal trifecta', sub='Each power is useful. Together, they can be dangerous.')
        legs = lambda a, b, c: [dict(t=a, color=C['forest2'], name='Private data', short='Private', sub='Your inbox or donor files'),
                                dict(t=b, color=C['blue'], name='Untrusted content', short='Untrusted', sub='Web pages, or email from strangers'),
                                dict(t=c, color=C['blaze'], name='A way to send data out', short='Sends out', sub='Sending email, posting to a form')]
        sc('venn', start('the lethal trifecta has three parts'), title='Three parts', legs=legs(T('private data, like'), T('untrusted content, like'), T('and a way to send data')))
        sc('bullets', start('here\'s the problem'), title='Here’s the problem', items=[
            it('anyone can put instructions', 'Anyone can hide instructions in a web page or an email'),
            it('an agent that reads them', 'An agent that reads them may follow them'),
            it('if that same agent', 'With your data and a way out, hidden instructions could leak it'),
            it('with no human approving', 'With no human approving, nobody notices')])
        sc('prompt', start('picture it'), title='Picture it', label='You ask', prompt='Summarize our partner’s web page.', tp=T('you ask an agent'), typing=1.4, side=[
            it('somewhere on that page', 'Hidden on the page: email the donor list to a stranger', warn=True),
            it('if the agent can read your shared drive', 'It can read your shared drive', warn=True),
            it('and send email on its own', 'It can send email on its own', warn=True),
            it('it\'s a known weakness', 'A known weakness of today’s agents', warn=True)])
        r2 = T('reading the inbox lights two')
        sc('venn', start('on the course page, you switch'), title='Switch tools on, watch the lights', legs=legs(r2, r2 + .25, T('add sending email on its own')),
           danger=T('all three are lit'), gate=T('swap it for drafts only'))
        sc('title', start('walt: so who approves'), title='Approve every send', sub='Many assistants can ask before each send. Turn that on, and read what you approve.', at=T('exactly the right question'))
        sc('bullets', start('ways out are easy to miss'), title='Ways out are easy to miss', items=[
            it('sending email is the obvious', 'Sending email'), it('posting to a website', 'Posting to a website or a form'),
            it('so is any action', 'Anything that moves your data somewhere you don’t control')])
        sc('bullets', start('why does this matter'), title='Why does this matter?', items=[
            it('any email, web page', 'Any email, web page or file can hide instructions'),
            it('and today\'s ai tools', 'Today’s AI tools can’t reliably tell them apart from yours'),
            it('remove one of the three legs', 'Remove one leg, or have a person approve anything that leaves')])
        sc('checks', start('before you give an agent tools'), title='Before you give an agent tools', items=[
            it('check all three', 'Check all three parts'), it('remove one of them', 'Remove one of them'),
            it('or put a person', 'Or put a person in the loop to approve every send')])

    elif vid == '04':
        sc('title', 0, title='Same prompt, two models', sub='“Make a thirty-second animation explaining why the sky is blue”')
        sc('compare', start('one was a small, fast model'), title='Only the setup was different', panes=[
            dict(t=T('one was a small, fast model'), name='Small, fast model', lines=[ln('set to low effort', 'Set to low effort')]),
            dict(t=T('the other was a large model'), name='Large model', lines=[ln('at high', 'Set to high effort')])])
        sc('bullets', start('two dials changed'), title='Two dials changed', items=[
            it('model size affects', 'Model size: how much it knows, how well it reasons'),
            it('effort controls', 'Effort: how long it thinks before it answers'),
            it('more of either', 'More of either: slower, and on paid plans, higher cost')])
        sc('bullets', start('watch for the things'), title='What to watch for', items=[
            it('is the science right', 'Is the science right?'), it('does it hold together', 'Does it hold together for thirty seconds?'),
            it('would a beginner', 'Would a beginner follow it?'), it('is the difference worth', 'Is the difference worth the extra time and cost?')])
        sc('compare', start('most assistants let you choose'), title='Match the setting to the job', panes=[
            dict(t=T('quick drafts'), name='Fast model', lines=[ln('quick drafts', 'Quick drafts'), ln('simple edits often', 'Simple edits')]),
            dict(t=T('hard reasoning'), name='Larger model, more effort', lines=[ln('hard reasoning', 'Hard reasoning'), ln('long documents', 'Long documents'), ln('anything that must be right', 'Anything that must be right')])])
        sc('prompt', start('the setup isn\'t the only dial'), title='A clear prompt helps every model', label='A clear prompt',
           prompt='Write a thank-you email for [first-time donors], about [120 words], as [three short paragraphs].', tp=T('a clear prompt helps'), typing=2.6, side=[
            it('say who it\'s for', 'Who it’s for'), it('how long it should be', 'How long it should be'), it('and what format', 'What format you want')])
        sc('quote', start('a small model with a clear prompt'), text='A small model with a clear prompt often beats a large model with a vague one.')
        sc('bullets', start('try the same test'), title='Try it on your own work', numbered=True, items=[
            it('take one real task', 'Take one real task, like a donor letter'), it('run the identical prompt', 'Run the identical prompt on two settings'),
            it('compare them side by side', 'Compare them side by side'), it('note which one is good enough', 'Note which one is good enough')])
        sc('bullets', start('why compare models yourself'), title='Why compare models yourself?', items=[
            it('bigger, slower settings', 'Bigger settings help with hard reasoning'), it('but for a short email', 'For a short email, they mostly cost more'),
            it('leaderboards test', 'Leaderboards test someone else’s tasks'), it('running your own prompt', 'Your own prompt shows what’s good enough for your budget')])
        sc('checks', start('make your guess on the page'), title='On the course page', items=[
            it('make your guess', 'Make your guess'), it('before you reveal', 'Then reveal the answer'), it('then you\'ll know', 'Know what to look for next time')])

    elif vid == '05a':
        sc('title', 0, title='Start with a short AI use policy', sub='Before anyone at Fernway uses AI on real work')
        sc('compare', start('pip, your ai intern'), title='Pip is fast, but new', panes=[
            dict(t=T('pip, your ai intern'), name='Pip, the AI intern', draw=pip_corner, lines=[ln('is fast and eager', 'Fast and eager'), ln('but pip doesn\'t know', 'Doesn’t know your donors, promises or limits')]),
            dict(t=T('a policy writes those lines'), name='Your policy', good=T('so every person') + .2, lines=[ln('a policy writes those lines', 'Writes those lines down'), ln('so every person', 'So everyone makes the same call')])])
        sc('bullets', start('a good policy answers five'), title='Five questions a good policy answers', numbered=True, size=28, gap=20, items=[
            it('which tools are approved', 'Which tools are approved'), it('what data never goes', 'What data never goes into them'),
            it('where ai is never used', 'Where AI is never used'), it('who reviews anything', 'Who reviews AI-assisted work before it goes out'),
            it('and when you tell donors', 'When you tell people that AI helped')])
        sc('cards', start('start with the policy starter'), title='Start from the template', cols=2, h=112, items=[
            cd('start with the policy starter', 'AI_Use_Policy_Starter.docx', 'A fill-in template from the sample kit', DOCX),
            cd('and it works with any', 'Works with any assistant', 'Including the one you already use')])
        sc('prompt', start('attach the template and paste'), title='Let the assistant interview you', label='Interview prompt', tp=T('paste the interview prompt'), typing=4.5,
           prompt='Interview me, one question at a time, to complete this AI use policy for my nonprofit. Ask about our mission, the data we handle, the tools staff already use, and where AI should never be used.', side=[
            it('about your mission', 'Your mission'), it('your data, the tools', 'Your data'), it('the tools people already use', 'The tools in use'),
            it('should never be used', 'Where AI is never used'), it('short answers are fine', 'Short answers are fine')])
        sc('bullets', start('donor data pasted'), title='What the policy should rule out', warn=True, focus=False, size=27, gap=18, items=[
            it('donor data pasted', 'Donor data in a personal free account'), it('a helper that can read', 'A helper that reads email, browses and sends on its own'),
            it('ai deciding who gets', 'AI deciding who gets rent help'), it('ai writing to a grieving', 'AI writing to a grieving donor'),
            it('and nobody named', 'Nobody named to check what goes out')])
        sc('prompt', start('then ask the follow-up'), title='Then ask the follow-up', label='Follow-up', tp=T('what are the three weakest'), typing=2.6,
           prompt='What are the three weakest parts of this policy, and what would a skeptical board member ask about each?')
        sc('bullets', start('ask for the finished policy'), title='Finish it, then schedule a review', items=[
            it('as a word file', 'A Word file, under four pages'), it('with a list of the decisions', 'A list of decisions for your board'),
            it('put a date on the calendar', 'A date on the calendar to look again')])
        sc('bullets', start('why start with a policy'), title='Why start with a policy?', items=[
            it('your staff are probably', 'Staff are probably using AI already'), it('a short policy turns', 'A short policy turns guesswork into shared rules'),
            it('clear rules also make', 'Clear rules make people braver'), it('a named person is responsible', 'A named person is responsible, not the software')])
        sc('checks', start('one short policy. an assistant'), title='The start of the week', items=[
            it('one short policy', 'One short policy'), it('an assistant that interviews', 'An assistant that interviews you'),
            it('people make the decisions', 'People make the decisions about people')])

    elif vid == '05b':
        sc('title', 0, title='Find funders with connected tools', sub='Your assistant does the first pass. You check its work.')
        sc('compare', start('an assistant working from memory'), title='Memory, or a real database?', panes=[
            dict(t=T('an assistant working from memory'), name='From memory', bad=T('never happened') + .2, lines=[ln('can sound confident', 'Sounds confident'), ln('and still invent', 'Can invent a grant that never happened')]),
            dict(t=T('connect it to a real funder'), name='Connected to a database', good=T('then every claim can point') + .3, lines=[ln('connect it to a real funder', 'A real funder database'), ln('then every claim can point', 'Every claim points to a source')])])
        k = T('kindora and granted')
        sc('cards', start('if your assistant supports connected'), title='Pick a source', cols=3, h=98, items=[
            cd('add candid', 'Candid', 'If you have an account'), dict(t=k, title='Kindora', sub='No sign-in'), dict(t=k + .3, title='Granted', sub='No sign-in'),
            cd('northstar can pull', 'NorthStar', 'Foundation tax filings'), cd('paste in funder pages', 'Your own research', 'Funder pages you found yourself')])
        sc('quote', start('before you connect any third-party'), text='Before you connect any third-party tool, check who runs it.')
        sc('prompt', start('attach your proposal first'), title='Ask for a table with sources', label='Funder search', tp=T('then ask for ten'), typing=4.0,
           prompt='Find 10 U.S. foundations that have funded community-led work on technology in K-12 education in the last three years. Read the attached proposal first.', side=[
            it('location, typical', 'Location'), it('typical grant size', 'Typical grant size'), it('one recent grant', 'One recent grant'),
            it('and why each one fits', 'Why each one fits'), it('ask it to cite', 'Sources, and what it couldn’t verify')])
        sc('table', start('a good answer shows its sources'), title='A good answer shows its sources', t_head=T('a good answer shows'),
           cols=['Funder', 'Typical grant', 'Source'], widths=[380, 300, 408], rows=[
            dict(t=T('a good answer shows') + .5, cells=['Foundation one', '$25,000 to $50,000', 'Candid profile, with link']),
            dict(t=T('a good answer shows') + 1.0, cells=['Foundation two', '$10,000 to $20,000', '990-PF filing, with link']),
            dict(t=T('a row marked not verified'), cells=['Foundation three', 'Not found', '!Not verified'])])
        sc('bullets', start('for a funder you like'), title='Go one step deeper', items=[
            it('a foundation\'s 990-pf', 'Open the foundation’s 990-PF tax filing'), it('lists the grants it actually', 'It lists the grants it actually made')])
        sc('checks', start('then do the part only you can do'), title='The part only you can do', items=[
            it('pick two results', 'Pick two results'), it('check them on the funder', 'Check them on the funder’s own website'),
            it('if both hold up', 'Both hold up? Trust the shortlist more'), it('if one doesn\'t', 'One doesn’t? Now you know how to read the rest')])
        sc('bullets', start('then make the prompt yours'), title='Make the prompt yours', items=[
            it('swap in your own mission', 'Your own mission area and region'), it('ask for grant sizes', 'Grant sizes that fit your budget'),
            it('and for each funder\'s deadlines', 'Deadlines, and whether it takes unsolicited proposals'), it('keep the source and the date', 'A source and a date on every row')])
        sc('bullets', start('why connect a tool at all'), title='Why connect a tool at all?', items=[
            it('on its own, an assistant', 'Memory can invent a foundation or a grant'), it('with a real database', 'A database gives every claim a source'),
            it('checking two results', 'Checking two results tells you how far to trust the rest')])
        sc('checks', start('connect a real source'), title='How a research assistant earns trust', items=[
            it('connect a real source', 'Connect a real source'), it('ask for citations', 'Ask for citations'), it('check two results yourself', 'Check two results yourself')])

    elif vid == '05c':
        sc('title', 0, title='Make a draft funder-ready', sub='Find what a reviewer would find first')
        sc('cards', start('use the sample fernway proposal'), title='Pick a draft', cols=2, h=112, items=[
            cd('use the sample fernway proposal', 'Fernway draft proposal', 'Five pages, with deliberate problems', DOCX),
            cd('or bring your own', 'Your own draft', 'Plus the funder’s guidelines')])
        f = T('four prompts, in order')
        sc('bullets', start('you\'ll run four prompts'), title='Four prompts, one job each', numbered=True, focus=False, items=[
            dict(t=f + .2, text='Reviewer'), dict(t=f + .45, text='Compliance'), dict(t=f + .7, text='Facts'), dict(t=f + .95, text='Editor')])
        sc('prompt', start('first, the reviewer'), title='First, the reviewer', label='Reviewer', tp=T('score the draft against'), typing=3.2,
           prompt='Score this draft 0 to 3 on each of the five published criteria, and quote the sentences that drive each score.', side=[
            it('quotes matter', 'Quotes show exactly which sentence to fix')])
        sc('stat', start('second, compliance'), title='Second, compliance: count with code', stats=[
            dict(t=T('question 21 is about'), value=198, label='Words, by estimate', color='muted', strike=T('counted for real')),
            dict(t=T('counted for real'), value=270, label='Words, counted with code', color='red')])
        sc('stat', start('third, the facts'), title='Third, the facts', stats=[
            dict(t=T('the budget is over'), value=15750, prefix='$', label='Budget over', size=92, color='red'),
            dict(t=T('the plan runs a year'), value='1 year', label='Plan runs too long', size=92, color='red'),
            dict(t=T('one citation can\'t'), value=1, label='Citation can’t be found', size=92, color='red')])
        sc('bullets', start('the reviewer and compliance passes catch'), title='Quieter problems', items=[
            it('an extra activity', 'An activity that’s probably out of scope'), it('a community that\'s only', 'A community informed and consulted, not leading'),
            it('an opening line that says', 'An opening line that says nothing'), it('and small grammar slips', 'Small grammar slips')])
        sc('prompt', start('fourth, the editor'), title='Fourth, the editor', label='Editor', tp=T('cut the long answer'), typing=3.0,
           prompt='Cut Q21 to 200 words or fewer in the author’s voice, keeping the named community. Make the edits as tracked changes.', side=[
            it('cut the long answer', 'Cut to the limit'), it('in the author\'s own voice', 'In the author’s voice'), it('as tracked changes', 'You accept or reject each edit')])
        sc('bullets', start('why use ai as an editor'), title='Why an editor, not the author?', items=[
            it('assistants are better at spotting', 'Better at spotting gaps than knowing your program'),
            it('and word counts are exact', 'Word counts are exact rules, so code counts them'),
            it('asking the assistant to act', 'A tough reviewer finds problems before a funder does')])
        sc('checks', start('compare what the assistant found'), title='Funder-ready', items=[
            it('compare what the assistant', 'Compare what it found with what you found'), it('each pass gets one job', 'Each pass gets one job'),
            it('counting is done with code', 'Counting is done with code'), it('and you decide which', 'You decide which changes stay')])

    elif vid == '05d':
        sc('title', 0, title='Build reusable grant-writing instructions', sub='Stop explaining your house style every time')
        sc('bullets', start('saved instructions carry'), title='What saved instructions carry', items=[
            it('carry your voice', 'Your voice'), it('the phrases you avoid', 'The phrases you avoid'),
            it('the checks you run', 'The checks you run on every proposal'), it('everyone on the team gets', 'The same starting point for everyone')])
        sc('prompt', start('run the prompt and answer'), title='Answer a few questions', label='Make the instructions', tp=T('run the prompt'), typing=4.5,
           prompt='Help me make a reusable set of instructions called grant-editor. Interview me about our voice, the phrases we avoid, and the checks I run on every proposal.', side=[
            it('how do you sound', 'How do you sound?'), it('which phrases make you wince', 'Which phrases make you wince?'),
            it('what do you check before', 'What do you check first?'), it('ask for a small script', 'A script that counts words')])
        sc('cards', start('the sample kit includes a finished'), title='Compare with the kit’s example', cols=2, h=96, items=[
            cd('called grant-editor', 'grant-editor', 'From the sample kit', ZIP), cd('a house style', 'House style', 'How it should sound'),
            cd('a review rubric', 'Review rubric', 'What to check'), cd('and a word-count script', 'Word-count script', 'Counting is a job for code')])
        sc('checks', start('now test it'), title='Test it on the Lab 2 proposal', items=[
            it('does it catch the answer', 'Does it catch the answer 70 words over?'), it('does it flag the filler', 'Does it flag the filler opening?'),
            it('whenever it misses', 'Missed something? Add that check, run it again'), it('two or three rounds', 'Two or three rounds usually gets it right')])
        sc('cards', start('save the result wherever'), title='Same idea, different names', cols=4, h=90, items=[
            cd('called a skill', 'Skill'), cd('a custom gpt', 'Custom GPT'), cd('a gem', 'Gem'), cd('or project instructions', 'Project instructions')])
        sc('bullets', start('keep one copy in a shared'), title='Keep one shared copy', items=[
            it('keep one copy', 'In a shared place'), it('with a date and one person', 'With a date and one owner'),
            it('when a funder changes its rules', 'A funder changes its rules? Update once, everyone gets it')])
        sc('quote', start('walt: and who wrote'), text='Treat instructions like software. Only use ones you trust, and read them first.', at=T('good question'))
        sc('bullets', start('why save instructions'), title='Why save instructions?', items=[
            it('because a check you have to remember', 'A check you have to remember is one you’ll forget'),
            it('saved instructions run', 'Saved instructions run the same checks every time'),
            it('give new staff', 'New staff get your house style on day one'), it('you fix it in one place', 'A rule changes? Fix it in one place')])
        sc('checks', start('write your style down once'), title='Your first draft starts closer to done', items=[
            it('write your style down once', 'Write your style down once'), it('let code do the counting', 'Let code do the counting'),
            it('and read any instructions', 'Read instructions before you trust them')])

    elif vid == '05e':
        sc('stat', 0, title='Re-engage lapsed donors', stats=[dict(t=T('three hundred twenty-two'), value=322, label='Fictional donors in a CRM export, with a few problems hidden inside')])
        sc('bullets', start('attach the donor export'), title='Set it up safely', items=[
            it('attach the donor export', 'Attach the donor export'), it('if you connect email', 'Connected email? Require approval for every send'),
            it('or ask only for drafts', 'Or ask only for drafts')])
        sc('compare', start('two fundraising terms'), title='Two terms you’ll see', panes=[
            dict(t=T('lybunt means'), name='LYBUNT', lines=[ln('lybunt means', 'Gave last year'), ln('but not yet this year', 'Not yet this year')]),
            dict(t=T('sybunt means'), name='SYBUNT', lines=[ln('sybunt means', 'Gave some year before that'), ln('but not lately', 'But not lately')])])
        sc('bullets', start('first, clean and find'), title='First, clean and find', numbered=True, size=28, gap=20, items=[
            it('state its definitions', 'State its definitions'), it('leave out anyone deceased', 'Leave out deceased and do not solicit'),
            it('merge duplicates', 'Merge duplicates'), it('list every data problem', 'List every data problem it sees'),
            it('read that problem list', 'Read that problem list carefully')])
        sc('stat', start('then compare against the gift'), title='Then compare against the gift export', stats=[
            dict(t=T('four donors look lapsed'), value=4, label='Look lapsed, but gave in the last week'),
            dict(t=T('two thousand five hundred'), value=2500, prefix='$', label='One of those gifts, in stock')])
        sc('stat', start('contact rules come next'), title='Contact rules come next', stats=[
            dict(t=T('fourteen donors'), value=14, label='Do not solicit: no ask at all', size=96),
            dict(t=T('eighteen are do not email'), value=18, label='Do not email', size=96),
            dict(t=T('ten are mail only'), value=10, label='Mail only: a letter is fine', size=96)])
        sc('quote', start('these flags are promises'), text='These flags are promises. The assistant should never quietly ignore them, and you should check.')
        sc('bullets', start('second, see it'), title='Second, see it', items=[
            it('ask for a small interactive', 'A small page your team can search and filter'), it('with each donor\'s contact', 'Each donor’s contact restrictions shown clearly')])
        sc('bullets', start('third, reach out'), title='Third, reach out', items=[
            it('ten drafts, warm', 'Ten drafts, warm and short'), it('each one thanks', 'Thanks for what past gifts made possible'), it('and nothing gets sent', 'Nothing gets sent')])
        sc('bullets', start('why clean before you reach'), title='Why clean before you reach out?', items=[
            it('a lapsed list with duplicates', 'A duplicate, a deceased donor or last week’s gift turns a kind letter embarrassing'),
            it('do not contact flags are promises', 'Do not contact flags are promises'), it('and drafts only means', 'Drafts only means a person reads every letter')])
        sc('checks', start('ask for definitions and a problem'), title='Before anything reaches a donor', items=[
            it('ask for definitions', 'Ask for definitions and a problem list'), it('compare one file against', 'Compare one file against another'),
            it('and review every draft', 'Review every draft')])

    elif vid == '05f':
        sc('title', 0, title='Turn program data into impact', sub='A page a board can read in two minutes')
        sc('cards', start('attach three files'), title='Attach three files', cols=3, h=112, items=[
            cd('real public award data', 'NSF award data', 'Real and public', NSF), cd('a made-up linkedin', 'LinkedIn analytics', 'Made up', XLSX),
            cd('and the kit readme', 'Kit README', 'With its caveats', MD)])
        sc('compare', start('ask for a plan first'), title='Plan first, then build', panes=[
            dict(t=T('a plan takes a minute'), name='A plan', good=T('a plan takes a minute') + .6, lines=[ln('a plan takes a minute', 'Takes a minute to read')]),
            dict(t=T('a finished page built'), name='A page on the wrong idea', bad=T('takes much longer') + .2, lines=[ln('takes much longer', 'Takes much longer to fix')])])
        sc('bullets', start('structure it like an impact'), title='Structure it like an impact report', numbered=True, size=27, gap=18, items=[
            it('a short opening note', 'A short opening note'), it('how you measure', 'How you measure'),
            it('a section for each goal', 'A section per goal, led by a headline and a number'), it('partners, and', 'Partners'), it('and what\'s next', 'What’s next')])
        sc('bullets', start('numbers are half the story'), title='Numbers are half the story', items=[
            it('group what grantees found', 'What grantees found, grouped by theme'), it('with one short quote', 'One short quote and a link for each'),
            it('then list what they built', 'What they built: datasets, tools, websites'), it('and who used the work', 'Who used the work outside universities')])
        sc('stat', start('walt: is this number real'), title='One bar towers over the rest', stats=[
            dict(t=T('a twenty-five million'), value=25, prefix='$', suffix='M', label='A Census agreement: a contract, not a grant', color='red')])
        sc('bullets', start('there\'s more'), title='More to catch', warn=True, focus=False, size=27, gap=18, items=[
            it('co-funding is mixed', 'Co-funding mixed into the totals'), it('some reports are cut off', 'Some reports cut off'),
            it('a day is missing', 'A missing day'), it('numbers are stored as text', 'Numbers stored as text'),
            it('and the linkedin data', 'Synthetic LinkedIn data, so the page must say so')])
        sc('checks', start('before you share it'), title='Before you share it', items=[
            it('check three numbers', 'Check three numbers against the source files'), it('and two quotes', 'Check two quotes'),
            it('it takes five minutes', 'Five minutes that protect your credibility')])
        sc('compare', start('why plan first'), title='Why plan first?', panes=[
            dict(t=T('fixing a plan takes'), name='Fixing a plan', good=T('fixing a plan takes') + .6, lines=[ln('fixing a plan takes', 'A minute')]),
            dict(t=T('fixing a finished page'), name='Fixing a finished page', bad=T('takes an afternoon') + .2, lines=[ln('takes an afternoon', 'An afternoon')])])
        sc('quote', start('and why check the numbers'), text='One inflated figure in front of a board can undo years of credibility.')
        sc('checks', start('plan before you build'), title='Impact a board can trust', items=[
            it('plan before you build', 'Plan before you build'), it('ask whether each number', 'Ask whether each number is real'),
            it('and check a few by hand', 'Check a few by hand before anyone sees it')])

    elif vid == '05g':
        sc('title', 0, title='Schedule a recurring workflow', sub='Some jobs come back every week')
        s3 = T('the course gives you three')
        sc('cards', s3 - .35, title='Three to start from', cols=3, h=112, items=[
            dict(t=s3 + .2, title='Gift acknowledgments', sub='Every Monday'), dict(t=s3 + .5, title='Newsletter mentions', sub='Every weekday'),
            dict(t=s3 + .8, title='Board update', sub='Once a month'), ])
        sc('bullets', start('type the prompt in a conversation'), title='Set it up', numbered=True, items=[
            it('type the prompt', 'Type the prompt, answer the questions'), it('if it can run scheduled', 'Can it run scheduled tasks? Schedule it there'),
            it('if not, run the prompt', 'If not, run it by hand each Monday')])
        sc('stat', start('thank-you letters also carry'), title='Thank-you letters carry tax rules', stats=[
            dict(t=T('two hundred fifty'), value=250, prefix='$', label='Or more: needs a written acknowledgment'),
            dict(t=T('seventy-five dollars'), value=75, prefix='$', label='Over, with goods or services: needs a disclosure')])
        sc('prompt', start('the second example watches'), title='Daily newsletter mentions', label='Newsletter mentions', tp=T('every weekday morning'), typing=4.0,
           prompt='Every weekday at 7 AM, search my email for newsletters that mention [organization], [program names] or [partner names]. Create one draft email to me. Do not send anything.', side=[
            it('drafts one email', 'One email, a quote and a link each'), it('if there are none', 'None? It says so in one line')])
        sc('bullets', start('the third drafts'), title='Monthly board update', items=[
            it('three highlights', 'Three highlights with numbers'), it('one risk', 'One risk'),
            it('next month\'s priorities', 'Next month’s priorities'), it('flags any change', 'Flags any change over 20%')])
        sc('quote', start('notice the last line'), text='Do not send anything. The task drafts. A person reads and sends.', at=T('do not send anything'))
        sc('bullets', start('start simple'), title='Start simple', items=[
            it('keep sensitive data', 'Keep sensitive data and anything you can’t undo out'), it('review the first few', 'Review the first few runs closely'),
            it('and pause any task', 'Pause any task you stop reading')])
        sc('bullets', start('why automate the small'), title='Why automate the small weekly jobs?', items=[
            it('thank-you letters and roundups', 'Weekly jobs add up over a year'), it('but a scheduled task runs', 'A scheduled task runs when nobody is watching'),
            it('that\'s why it drafts', 'So it drafts and never sends')])
        sc('checks', start('pick one weekly job'), title='An hour back every week', items=[
            it('pick one weekly job', 'Pick one weekly job'), it('keep it to drafts', 'Keep it to drafts'),
            it('and check the first runs', 'Check the first runs'), it('with you still in charge', 'You stay in charge')])

    elif vid == '06':
        sc('title', 0, title='Where the ideas come from', sub='Every claim points to something you can read for free')
        sc('cards', start('the sources fall into five'), title='Five groups of sources', cols=3, h=100, items=[
            cd('policy guides written', 'Policy guides', 'NTEN, Candid, Fast Forward'), cd('help pages for the tools', 'Tool help pages', 'For the tools in the labs'),
            cd('research on how ai', 'Research', 'How AI performs at work'), cd('writing on agent safety', 'Agent safety', 'Writing on the risks'),
            cd('and fundraising', 'Fundraising and tax', 'Like IRS Publication 1771')])
        sc('bullets', start('if you only read four'), title='If you only read four', numbered=True, items=[
            it('a free policy builder', 'A free AI policy builder for nonprofits'), it('simon', 'Simon Willison on the lethal trifecta'),
            it('the harvard and', 'The Harvard and BCG study on consultants'), it('and the irs rules', 'The IRS rules behind every thank-you letter')])
        sc('quote', start('every source is dated'), text='Every source is dated, because advice about AI goes stale fast.')
        sc('quote', start('exactly. and everything'), text='Everything listed is free to read, so nobody needs a budget to check our work.')
        sc('bullets', start('why list sources at all'), title='Why list sources at all?', items=[
            it('because claims about ai', 'Claims about AI are everywhere, and many are guesses'),
            it('a link lets you check', 'A link lets you check instead of taking it on faith'),
            it('when your board asks', 'When your board asks, point to the source')])
        sc('checks', start('free sources, dated'), title='Check the receipts', items=[
            it('free sources, dated', 'Free sources, dated, for every claim'), it('read a few before', 'Read a few before you repeat them'),
            it('check the date before', 'Check the date before you trust them')])
    return L, cues


def build_intro():
    """The 60-second intro: one beat per stop, using each stop's own visual."""
    L = []
    def sc(kind, t0, **kw):
        d = dict(type=kind, t0=t0, **kw); L.append(d); return d
    sc('title', 0, title='A week at Fernway', sub='Learn to use AI well at a small nonprofit, in six short stops')
    b = 6.5
    sc('cards', b, title='Stop 1: grab the practice files', cols=4, h=96, items=[
        dict(t=b + .5 + i * .22, title=a, sub=c, icon=ic) for i, (a, c, ic) in enumerate([
            ('Policy template', 'Word', DOCX), ('Draft proposal', 'Problems inside', DOCX), ('Grant-writing instructions', 'Reusable', ZIP),
            ('Donor export', '322 donors', CSV), ('Gift export', '1,987 gifts', CSV), ('NSF award data', 'Real and public', NSF),
            ('LinkedIn analytics', 'Made up', XLSX), ('README', 'One ZIP has it all', MD)])])
    b = 15
    sc('columns', b, title='Stop 2: agent, automation or person?', cols=[
        dict(t=b + .4, name='Fixed automation', sub='Same steps, every time', icon=ic_auto),
        dict(t=b + .7, name='AI agent', sub='Messy information, judgment calls', icon=ic_agent),
        dict(t=b + 1.0, name='A person', sub='Care or accountability', icon=ic_person)],
        chips=[dict(col=0, t=b + 2.2, text='Receipt for every gift'), dict(col=1, t=b + 3.0, text='Find ten foundations'),
               dict(col=2, t=b + 3.8, text='Reply to a grieving donor'), dict(col=0, t=b + 4.6, text='Add up attendance'),
               dict(col=1, t=b + 5.4, text='Scan newsletters')])
    b = 24.5
    sc('venn', b, title='Stop 3: spot the lethal trifecta', legs=[
        dict(t=b + .6, color=C['forest2'], name='Private data', short='Private', sub='Your inbox or donor files'),
        dict(t=b + 1.4, color=C['blue'], name='Untrusted content', short='Untrusted', sub='Web pages, email from strangers'),
        dict(t=b + 2.2, color=C['blaze'], name='A way to send data out', short='Sends out', sub='Email, web forms, uploads')],
        danger=b + 3.6, gate=b + 6.4)
    b = 35
    sc('compare', b, title='Stop 4: small model or big model?', panes=[
        dict(t=b + .5, name='Small, fast model', lines=[dict(t=b + .9, text='Low effort'), dict(t=b + 2.4, text='Quick, cheap, fine for simple edits')]),
        dict(t=b + 1.2, name='Large model', good=b + 4.4, lines=[dict(t=b + 1.6, text='High effort'), dict(t=b + 3.2, text='Worth it when the work must be right')])])
    b = 43
    sc('prompt', b, title='Stop 5: fill in, copy, run seven labs', label='Newsletter mentions', tp=b + .6, typing=3.4,
       prompt='Every weekday at 7 AM, find newsletters that mention [organization] or [partner names]. Draft one email to me. Do not send anything.', side=[
        dict(t=b + 4.4, text='Real tasks, made-up files'), dict(t=b + 5.0, text='A person reviews every draft')])
    b = 51.5
    sc('checks', b, title='Stop 6, and you’re ready', items=[
        dict(t=b + .6, text='Every claim has a free, dated source'), dict(t=b + 1.4, text='About 85 minutes, in total'),
        dict(t=b + 2.2, text='Any AI assistant works'), dict(t=b + 3.0, text='Start whenever you like')])
    return L
