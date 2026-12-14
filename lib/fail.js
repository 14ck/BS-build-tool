'use strict';

// An expected failure: its message is shown to the user without a stack trace.
class Fail extends Error {}

module.exports = { Fail };
