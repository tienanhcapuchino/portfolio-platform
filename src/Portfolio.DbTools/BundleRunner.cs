using System.Diagnostics;

namespace Portfolio.DbTools;

/// <summary>Runs the EF Core migration bundle and forwards its output line by line.</summary>
public interface IBundleRunner
{
    Task<int> RunAsync(string bundlePath, Action<string> onOutput, CancellationToken cancellationToken);
}

public sealed class ProcessBundleRunner : IBundleRunner
{
    public async Task<int> RunAsync(string bundlePath, Action<string> onOutput, CancellationToken cancellationToken)
    {
        // The bundle inherits the environment, which is where it reads the connection string.
        var start = new ProcessStartInfo(bundlePath)
        {
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
        };

        using var process = new Process { StartInfo = start };
        DataReceivedEventHandler forward = (_, line) =>
        {
            if (!string.IsNullOrWhiteSpace(line.Data))
            {
                onOutput(line.Data);
            }
        };
        process.OutputDataReceived += forward;
        process.ErrorDataReceived += forward;

        process.Start();
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
        await process.WaitForExitAsync(cancellationToken);
        return process.ExitCode;
    }
}
