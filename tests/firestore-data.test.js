const assert = require('node:assert/strict');
const test = require('node:test');

const { parseStudent } = require('../js/firestore-data.js');

test('trims text and converts the year into an integer', () => {
    assert.deepEqual(
        parseStudent('  Михаил  ', '  Разработка  ', '2027'),
        {
            value: {
                name: 'Михаил',
                specialty: 'Разработка',
                grad_year: 2027,
            },
        },
    );
});

test('rejects empty names and specialties', () => {
    assert.equal(parseStudent(' ', 'Разработка', '2027').error, 'Заполните имя и специальность');
    assert.equal(parseStudent('Михаил', '', '2027').error, 'Заполните имя и специальность');
});

test('rejects non-integer and out-of-range years', () => {
    const message = 'Год выпуска должен быть числом от 1900 до 2100';

    assert.equal(parseStudent('Михаил', 'Разработка', '2027.5').error, message);
    assert.equal(parseStudent('Михаил', 'Разработка', '1899').error, message);
    assert.equal(parseStudent('Михаил', 'Разработка', '2101').error, message);
});
