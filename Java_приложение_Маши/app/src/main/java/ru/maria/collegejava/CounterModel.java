package ru.maria.collegejava;

final class CounterModel {
    private int count = 0;

    String buildMessage(String input) {
        count++;
        String cleanInput = input == null ? "" : input.trim();
        if (cleanInput.isEmpty()) {
            return "Нажатий: " + count;
        }
        return cleanInput + " (" + count + ")";
    }

    int getCount() {
        return count;
    }
}
