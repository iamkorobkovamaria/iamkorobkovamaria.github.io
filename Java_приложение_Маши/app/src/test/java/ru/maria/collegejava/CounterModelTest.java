package ru.maria.collegejava;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public final class CounterModelTest {
    @Test
    public void incrementsCounterWhenTextIsEmpty() {
        CounterModel model = new CounterModel();

        assertEquals("Нажатий: 1", model.buildMessage("   "));
        assertEquals("Нажатий: 2", model.buildMessage(null));
        assertEquals(2, model.getCount());
    }

    @Test
    public void appendsCounterToTrimmedText() {
        CounterModel model = new CounterModel();

        assertEquals("Привет (1)", model.buildMessage("  Привет  "));
        assertEquals("Java (2)", model.buildMessage("Java"));
    }
}
