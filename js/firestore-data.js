(function (root) {
    'use strict';

    function parseStudent(name, specialty, graduationYear) {
        var cleanName = String(name || '').trim();
        var cleanSpecialty = String(specialty || '').trim();
        var year = Number(graduationYear);

        if (!cleanName || !cleanSpecialty) {
            return { error: 'Заполните имя и специальность' };
        }
        if (!Number.isInteger(year) || year < 1900 || year > 2100) {
            return { error: 'Год выпуска должен быть числом от 1900 до 2100' };
        }

        return {
            value: {
                name: cleanName,
                specialty: cleanSpecialty,
                grad_year: year
            }
        };
    }

    var api = Object.freeze({ parseStudent: parseStudent });
    root.FirestoreData = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
