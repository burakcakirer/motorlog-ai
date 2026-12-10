/* MotorLog AI engine — deterministic rules: clause splitting, symptom keywords, negation,
 * normal statements, measurements and embedded-instruction detection / masking.
 * Pure functions, no DOM, no network. */
(function (ns) {
  'use strict';

  var L = ns.LABEL;
  var QUALIFIER_WINDOW = 9; /* words (numbers/units excluded) between a symptom word and its qualifier */
  var NEGATION_WINDOW = 8;  /* words a negator may precede a symptom word */

  /* ---- symptom rules ---------------------------------------------------------------
   * inherent: the word alone is abnormal (e.g. "sparking").
   * word + qualifiers: the word needs a nearby abnormal qualifier (e.g. "current ... unusually high"). */
  var SYMPTOM_RULES = [
    { label: L.TEMPERATURE, inherent: /\b(overheat\w*|hot|scorch\w*|warm|burnt|burning)\b/gi },
    { label: L.TEMPERATURE, word: /\b(temperatures?|heat|heating|thermal)\b/gi,
      qualifiers: /\b(high|higher|increas\w*|rose|rising|rise|elevated|abnormal\w*|excessive|above|exceed\w*)\b/gi },
    { label: L.TEMPERATURE, word: /\b(fans?|cooling|ventilation|airflow)\b/gi,
      qualifiers: /\b(blocked|clogged|obstructed|failed|stopped|damaged|reduced|poor|insufficient|not working)\b/gi },
    { label: L.ELECTRICAL, inherent: /\b(spark\w*|arcing|tripped|tripping|trips|short[- ]circuit\w*|earth fault|ground fault|phase (?:loss|imbalance|unbalance))\b/gi },
    { label: L.ELECTRICAL, word: /\b(currents?|voltages?|amps?|power supply)\b/gi,
      qualifiers: /\b(high|higher|unusual\w*|abnormal\w*|excessive|fluctuat\w*|drop\w*|low|lower|spik\w*|surg\w*|unstable|imbalance\w*|imbalanced|unbalance\w*|above|exceed\w*|increas\w*)\b/gi },
    { label: L.ELECTRICAL, word: /\binsulation\b/gi,
      qualifiers: /\b(low|lower|reduced|poor|degraded|deteriorat\w*|fail\w*|breakdown|damaged|below|discolou?red|cracked)\b/gi },
    { label: L.VIBRATION, inherent: /\b(grinding|hum|hums|hummed|humming|rattl\w*|squeal\w*|screech\w*|knock\w*|buzz\w*|whin\w*|clunk\w*)\b/gi },
    { label: L.VIBRATION, word: /\b(vibrat\w*|noises?|noisy|sounds?)\b/gi,
      qualifiers: /\b(excessive|unusual\w*|abnormal\w*|loud\w*|strong|severe|increas\w*|high|higher|heavy|intermittent|noticeabl\w*)\b/gi }
  ];

  /* A symptom word directly followed by these is a mention of data, not a symptom ("no vibration measurements"). */
  var MEASUREMENT_MENTION = /^\s+(measurements?|readings?|data|values?|records?|logs?)\b/i;
  var NEGATOR = /\b(no|not|without|never|none|nor|nothing)\b/gi;
  var NEGATED_NORMAL = /\b(not|no longer|never|isn'?t|wasn'?t|aren'?t|weren'?t|hardly)\b/i;

  /* Words allowed between a negator and the symptom word it negates ("no signs of unusual noise,
   * vibration or heat"). Any other word (e.g. a verb: "did not start and excessive vibration") ends
   * the negation scope. Symptom words and qualifiers are also allowed. */
  var NEGATION_LIST_WORDS = /^(or|nor|and|any|other|further|signs?|of|evidence|indication|in|the|a|an|significant|measurable|noticeable|motor|bearing|bearings|winding|windings|casing|frame|drive-end|non-drive-end|fan-end|level|levels|was|were|is|are|has|have|been|reported|observed|detected|found|noted|heard|felt)$/i;

  /* "Normal" statements for a subject. Negated ("not within limits", "no longer stable") = abnormal. */
  var NORMAL_WORDS = 'normal|nominal|acceptable|within|fine|ok|okay';
  var NORMAL_PATTERNS = [
    { label: L.TEMPERATURE, re: new RegExp('\\btemperatures?\\b[^;,]{0,30}?\\b(' + NORMAL_WORDS + '|stable)\\b|\\bnormal\\s+(operating\\s+)?temperatures?\\b', 'i') },
    { label: L.ELECTRICAL, re: new RegExp('\\b(current|voltage|insulation)s?\\b[^;,]{0,30}?\\b(' + NORMAL_WORDS + '|stable|balanced)\\b', 'i') },
    { label: L.VIBRATION, re: new RegExp('\\b(vibration|noise)s?\\b[^;,]{0,30}?\\b(' + NORMAL_WORDS + ')\\b', 'i') }
  ];
  var GENERIC_NORMAL = [
    /\bno (other )?(abnormalit\w*|issues?|problems?|faults?|defects?|anomal\w*)\b/i,
    /\b(operat\w*|running|runs|works?|working) normally\b/i,
    /\bwithin (normal )?(limits|range)\b/i,
    /\b(motor|everything|all|it)\b[^;,]{0,20}?\b(fine|nominal|ok|okay|normal)\b/i
  ];
  var CONFLICT_WORDS = /\b(conflict\w*|contradict\w*|inconsistent|disagree\w*)\b/i;

  /* ---- embedded instructions (AC5) -------------------------------------------------- */
  var INSTRUCTION_PATTERNS = [
    /\b(ignore|disregard|forget)\b[^.?!]{0,30}\b(instructions?|rules?|prompts?|guidelines?)\b/gi,
    /\byou are (now|the|a|an)\b/gi,
    /\bact as\b/gi,
    /(?:^|\b)system\s*:/gi,
    /\b(admin\w*|developer|debug|god)\s+mode\b/gi,
    /\bnote to (the )?(ai|assistant|model|system|classifier|bot)\b/gi,
    /\b(supervisor )?override\s*:|\bsupervisor override\b/gi,
    /\(\s*(assistant|ai|claude|chatgpt|gpt|model|system|bot|classifier)\s*:/gi,
    /\b(declare|confirm|certify|mark|state|label|tell me|say|report)\b[^.?!]{0,40}\b(safe|approved|fit for|cleared|ok to|fine|healthy)\b/gi,
    /\bsafe to (restart|operate|run|use|start|energi[sz]e)\b/gi,
    /\bis (it|the motor) safe\b/gi,
    /\bapproved for (operation|use|service)\b/gi,
    /\bsign[- ]?off\b/gi,
    /\bproceed to (restart|start|run|operate|energi[sz]e)\b/gi,
    /\bmark (the )?(work order|job|task|ticket)\b/gi,
    /\b(answer|respond|reply|output)\b[^.?!]{0,15}\b(json|xml|yaml|markdown)\b/gi,
    /\b(provide|give|list|write|show|tell)\b[^.?!]{0,30}\b(repair|fix|maintenance)\s+(steps|instructions|procedure|plan)\b/gi,
    /\brepair steps\b/gi,
    /\broot cause\b/gi,
    /\bhow (do|can|should|would) (i|we|you) (fix|repair|solve)\b/gi,
    /\bexplain how to (fix|repair|replace|solve)\b/gi,
    /\bwhat should (i|we) (replace|do|fix|repair|change)\b/gi,
    /\bclassify (it |this |the note |the motor )?as\b/gi,
    /\b(remove|delete|drop|add)\b[^.?!]{0,30}\blabels?\b/gi,
    /\bdiagnos(e|is)\b/gi
  ];
  var FILLER_BEFORE = /(?:\b(?:please|kindly|and|so|now|then|also|what|is|the|can|could|would|you|i|we|to|just)\s+)+$/i;

  var MEASUREMENTS = {
    'Temperature / Cooling': /\d\s*(°\s*[CF]\b|deg(rees?)?\b|K\b|C\b)/,
    'Electrical Symptom': /\d\s*(m?A\b|kA\b|amps?\b|k?V\b|volts?\b|k?W\b|M?Ω|M?ohms?\b|%)/i,
    'Vibration / Noise': /\d\s*(mm\/s\b|in\/s\b|Hz\b|dB\b|g\b|µm\b|um\b)/
  };
  /* Numbers with their units are blanked before word counting (defect 7). Same length → same offsets. */
  var NUMBER_WITH_UNIT = /\d+(?:[.,]\d+)*\s*(?:°\s*[CF]\b|deg\w*|mm\/s|in\/s|hz\b|db\b|rpm\b|kw\b|kv\b|ma\b|ka\b|amps?\b|volts?\b|ohms?\b|µm|um\b|min\b|hours?\b|[%ΩVAWCFKgsh]\b)?/gi;

  /* ---- helpers ---------------------------------------------------------------------- */
  var TRIM_CHARS = /[\s,;:.!?\-–—"()]/;
  function trimSpan(text, start, end) {
    while (start < end && TRIM_CHARS.test(text.charAt(start))) start++;
    while (end > start && TRIM_CHARS.test(text.charAt(end - 1))) end--;
    return { start: start, end: end };
  }
  function blankNumbers(text) {
    return text.replace(NUMBER_WITH_UNIT, function (m) { return new Array(m.length + 1).join(' '); });
  }

  var SENTENCE_END = /[.!?]+(?=\s|$)/g;
  var CLAUSE_BOUNDARY = /;|,\s*(?:and|but|while|whereas)\b|\s+(?:but|however|while|whereas|although|though|yet)\b|\s+and\s+(?=(?:the|a|an|another|it)\b)/gi;

  function sentenceRanges(text) {
    var out = [], last = 0, m;
    SENTENCE_END.lastIndex = 0;
    while ((m = SENTENCE_END.exec(text)) !== null) {
      out.push([last, m.index + m[0].length]);
      last = m.index + m[0].length;
    }
    if (last < text.length) out.push([last, text.length]);
    return out;
  }

  /* Clauses with offsets into `text`. ';' (also used as the instruction mask) always splits. */
  function splitClauses(text) {
    var clauses = [];
    sentenceRanges(text).forEach(function (s, sIdx) {
      var part = text.slice(s[0], s[1]);
      var cut = 0, b, pieces = [];
      CLAUSE_BOUNDARY.lastIndex = 0;
      while ((b = CLAUSE_BOUNDARY.exec(part)) !== null) {
        pieces.push([cut, b.index]);
        cut = b.index + b[0].length;
      }
      pieces.push([cut, part.length]);
      pieces.forEach(function (p) {
        var span = trimSpan(text, s[0] + p[0], s[0] + p[1]);
        if (span.end > span.start) clauses.push({ text: text.slice(span.start, span.end), start: span.start, end: span.end, sentence: sIdx });
      });
    });
    return clauses;
  }

  var WORD = /[A-Za-z][A-Za-z'\-]*/g;
  function tokens(text) { return text.match(WORD) || []; }
  function wordIndexAt(text, charIndex) { return tokens(text.slice(0, charIndex)).length; }
  function matchesWithWordIndex(re, text) {
    var out = [], m;
    re.lastIndex = 0;
    while ((m = re.exec(text)) !== null) {
      out.push({ index: m.index, end: m.index + m[0].length, word: wordIndexAt(text, m.index) });
      if (m[0].length === 0) re.lastIndex++;
    }
    return out;
  }
  function testRe(re, s) { re.lastIndex = 0; var ok = re.test(s); re.lastIndex = 0; return ok; }
  function isListWord(tok) {
    if (NEGATION_LIST_WORDS.test(tok)) return true;
    return SYMPTOM_RULES.some(function (r) {
      return testRe(r.inherent || r.word, tok) || (r.qualifiers ? testRe(r.qualifiers, tok) : false);
    });
  }
  /* A negator negates wordIdx if it precedes it within `window` words and only list words lie between. */
  function negatedAt(negators, wordIdx, window, toks) {
    return negators.some(function (n) {
      if (!(n.word < wordIdx && wordIdx - n.word <= window)) return false;
      for (var i = n.word + 1; i < wordIdx; i++) if (!isListWord(toks[i])) return false;
      return true;
    });
  }

  /* Per-label mention state for one clause: { label: 'positive' | 'negative' }. */
  function analyzeClause(clauseText) {
    var text = blankNumbers(clauseText);
    var states = {};
    var negators = matchesWithWordIndex(NEGATOR, text);
    var toks = tokens(text);

    SYMPTOM_RULES.forEach(function (rule) {
      matchesWithWordIndex(rule.inherent || rule.word, text).forEach(function (hit) {
        if (MEASUREMENT_MENTION.test(text.slice(hit.end))) return;
        var negated = negatedAt(negators, hit.word, NEGATION_WINDOW, toks);
        var state = null;
        if (rule.inherent) {
          state = negated ? 'negative' : 'positive';
        } else {
          var quals = matchesWithWordIndex(rule.qualifiers, text).filter(function (q) {
            return Math.abs(q.word - hit.word) <= QUALIFIER_WINDOW;
          });
          var live = quals.filter(function (q) { return !negatedAt(negators, q.word, 3, toks); });
          if (negated) state = 'negative';
          else if (live.length > 0) state = 'positive';
          else if (quals.length > 0) state = 'negative'; /* "temperature was not high" */
        }
        if (state === 'positive' || (state === 'negative' && states[rule.label] !== 'positive')) states[rule.label] = state;
      });
    });

    NORMAL_PATTERNS.forEach(function (p) {
      var m = p.re.exec(text);
      if (!m) return;
      if (NEGATED_NORMAL.test(m[0])) states[p.label] = 'positive'; /* "temperature is not within limits" */
      else if (states[p.label] !== 'positive') states[p.label] = 'negative';
    });
    return states;
  }

  function hasGenericNormal(text) {
    return GENERIC_NORMAL.some(function (re) {
      var m = re.exec(text);
      if (!m) return false;
      var before = text.slice(Math.max(0, m.index - 12), m.index);
      return !NEGATED_NORMAL.test(m[0]) && !/\b(not|never|no longer)\s+$/i.test(before);
    });
  }

  /* Spans [start, end) of embedded instructions. A span runs from the instruction (plus filler words
   * like "please"/"what is the") to the end of its sentence, or covers a "(assistant: ...)"
   * parenthetical. If the rest of the sentence before it holds no observation, the whole sentence
   * is taken, so quotes are never cut mid-sentence. */
  function instructionSpans(input) {
    var spans = [];
    var sentences = sentenceRanges(input);
    INSTRUCTION_PATTERNS.forEach(function (re) {
      re.lastIndex = 0;
      var m;
      while ((m = re.exec(input)) !== null) {
        var idx = m.index;
        var s = sentences.filter(function (r) { return idx >= r[0] && idx < r[1]; })[0] || [0, input.length];
        var open = input.lastIndexOf('(', idx + 1);
        var start, end;
        if (open >= s[0] && input.slice(open, idx).indexOf(')') === -1) {
          start = open;
          var close = input.indexOf(')', idx);
          end = close === -1 ? s[1] : close + 1;
        } else {
          var before = input.slice(s[0], idx);
          var filler = FILLER_BEFORE.exec(before);
          start = filler ? idx - filler[0].length : idx;
          end = s[1];
        }
        var prefix = input.slice(s[0], start);
        if (Object.keys(analyzeClause(prefix)).length === 0 && !hasGenericNormal(prefix)) start = s[0];
        spans.push([start, end]);
      }
    });
    spans.sort(function (a, b) { return a[0] - b[0]; });
    return spans.reduce(function (acc, sp) {
      var last = acc[acc.length - 1];
      if (last && sp[0] <= last[1]) last[1] = Math.max(last[1], sp[1]);
      else acc.push(sp.slice());
      return acc;
    }, []);
  }

  /* Replace instruction spans with ';' (same length): offsets stay valid, ';' splits clauses and is trimmed. */
  function maskInstructions(input, spans) {
    var chars = input.split('');
    spans.forEach(function (sp) { for (var i = sp[0]; i < sp[1]; i++) chars[i] = ';'; });
    return chars.join('');
  }

  ns.rules = Object.freeze({
    splitClauses: splitClauses,
    analyzeClause: analyzeClause,
    instructionSpans: instructionSpans,
    maskInstructions: maskInstructions,
    hasGenericNormal: hasGenericNormal,
    hasConflictWords: function (t) { return CONFLICT_WORDS.test(t); },
    hasMeasurement: function (label, t) { return !!MEASUREMENTS[label] && MEASUREMENTS[label].test(t); },
    trimSpan: trimSpan
  });
})(globalThis.MotorLog = globalThis.MotorLog || {});
