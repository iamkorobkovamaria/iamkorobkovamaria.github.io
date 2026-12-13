package ru.maria.collegejava;

import android.os.Bundle;
import android.widget.EditText;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

import com.google.android.material.floatingactionbutton.FloatingActionButton;

public final class MainActivity extends AppCompatActivity {
    private final CounterModel counterModel = new CounterModel();
    private EditText inputText;
    private TextView resultText;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        inputText = findViewById(R.id.input_text);
        resultText = findViewById(R.id.result_text);
        FloatingActionButton actionButton = findViewById(R.id.fab_action);

        resultText.setText("Нажатий: 0");
        actionButton.setOnClickListener(view -> {
            String message = counterModel.buildMessage(inputText.getText().toString());
            resultText.setText(message);
        });
    }
}
