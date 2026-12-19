import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nomeInvitato} from '../src/nomeInvitato.ts';

const cases: [string[], string][] = [[["Claudio"],"Claudio"],[[],""],[[""],""],[["  Maria  Rosa "],"Maria Rosa"],[["José"],"José"],[["D’Angelo"],"D’Angelo"],[["Giovanni-Battista"],"Giovanni-Battista"],[["Marta","Ada"],""],[["<b>Ada</b>"],""],[["marta@example.com"],""],[["XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"],""],[[" \r\nClaudio"],""],[["张伟"],"张伟"],[["José"],"José"]];
for (const [i, [values, expected]] of cases.entries()) {
  test('Firma da invito ' + (i+1), () => {
    const params = new URLSearchParams();
    for (const value of values) params.append('nome', value);
    assert.equal(nomeInvitato(new URLSearchParams(params.toString()).getAll('nome')), expected);
  });
}
