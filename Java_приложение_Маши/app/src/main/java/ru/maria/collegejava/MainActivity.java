package ru.maria.collegejava;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.google.android.material.floatingactionbutton.FloatingActionButton;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;

public final class MainActivity extends AppCompatActivity {
    private static final int NOTIFICATION_PERMISSION_REQUEST = 1001;

    private final CounterModel counterModel = new CounterModel();
    private EditText inputText;
    private TextView resultText;
    private TextView pushStatus;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        inputText = findViewById(R.id.input_text);
        resultText = findViewById(R.id.result_text);
        FloatingActionButton actionButton = findViewById(R.id.fab_action);
        Button pushButton = findViewById(R.id.push_button);
        pushStatus = findViewById(R.id.push_status);

        resultText.setText("Нажатий: 0");
        actionButton.setOnClickListener(view -> {
            String message = counterModel.buildMessage(inputText.getText().toString());
            resultText.setText(message);
        });
        pushButton.setOnClickListener(view -> requestPushToken());
    }

    private void requestPushToken() {
        if (!ensureFirebaseInitialized()) {
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && ContextCompat.checkSelfPermission(
                        this,
                        Manifest.permission.POST_NOTIFICATIONS
                ) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                    this,
                    new String[]{Manifest.permission.POST_NOTIFICATIONS},
                    NOTIFICATION_PERMISSION_REQUEST
            );
        }

        pushStatus.setText("Push-уведомления: получаем FCM-токен…");
        try {
            FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task -> {
                if (!task.isSuccessful()) {
                    Exception error = task.getException();
                    String reason = error != null && error.getMessage() != null
                            ? error.getMessage()
                            : "неизвестная ошибка";
                    pushStatus.setText(
                            "Push-уведомления: не удалось получить токен — " + reason
                    );
                    return;
                }

                pushStatus.setText("FCM-токен: " + task.getResult());
            });
        } catch (RuntimeException error) {
            pushStatus.setText(
                    "Push-уведомления: ошибка FCM — " + error.getMessage()
            );
        }
    }

    private boolean ensureFirebaseInitialized() {
        if (!FirebaseApp.getApps(this).isEmpty()) {
            return true;
        }

        try {
            FirebaseOptions options = new FirebaseOptions.Builder()
                    .setApplicationId(FirebasePushConfig.APPLICATION_ID)
                    .setApiKey(FirebasePushConfig.API_KEY)
                    .setProjectId(FirebasePushConfig.PROJECT_ID)
                    .setGcmSenderId(FirebasePushConfig.SENDER_ID)
                    .build();
            FirebaseApp.initializeApp(this, options);
            return true;
        } catch (RuntimeException error) {
            pushStatus.setText(
                    "Push-уведомления: ошибка Firebase — " + error.getMessage()
            );
            return false;
        }
    }
}
