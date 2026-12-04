using System;
using System.Collections.Generic;
using System.Linq;
using FsCheck;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;

namespace ManagedAgentBroker.Domain.Tests.Generators;

public enum ReworkSequenceStep
{
    HoSelfEdit,
    ReturnToBranchAndResubmit
}

public static class DomainArbitraries
{
    public static Arbitrary<string> ValidThaiCitizenId()
    {
        var gen =
            from firstDigit in Gen.Choose(1, 8)
            from middleDigits in Gen.ListOf(11, Gen.Choose(0, 9))
            select BuildValidThaiId(firstDigit, middleDigits.ToArray());

        return Arb.From(gen);
    }

    public static Arbitrary<List<ReworkSequenceStep>> ReworkStepSequence()
    {
        var itemGen = Gen.Elements(ReworkSequenceStep.HoSelfEdit, ReworkSequenceStep.ReturnToBranchAndResubmit);
        return Arb.From(Gen.NonEmptyListOf(itemGen).Select(l => l.Take(5).ToList()));
    }

    public static Arbitrary<(string AgentCode, string SourceCode)> CodePair()
    {
        var gen =
            from agentNum in Gen.Choose(100000, 999999)
            from sourceNum in Gen.Choose(1000, 9999)
            select ($"AG-{agentNum}", $"SRC-{sourceNum}");

        return Arb.From(gen);
    }

    private static string BuildValidThaiId(int firstDigit, int[] elevenDigits)
    {
        var digits = new int[13];
        digits[0] = firstDigit;
        for (var i = 0; i < 11; i++) digits[i + 1] = elevenDigits[i];

        var sum = 0;
        for (var i = 0; i < 12; i++) sum += digits[i] * (13 - i);
        digits[12] = (11 - (sum % 11)) % 10;

        return string.Concat(digits.Select(d => d.ToString()));
    }
}
